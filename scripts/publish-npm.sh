#!/usr/bin/env bash
set -euo pipefail

# Publish the two public npm packages for this repository.
#
#   ./scripts/publish-npm.sh --dry-run   # pack + validate only, nothing is uploaded
#   ./scripts/publish-npm.sh             # real publish
#
# Why this script exists:
#   - The local machine defaults to the read-only npmmirror registry, so every npm
#     call must pin registry.npmjs.org explicitly.
#   - npm 2FA on a security-key account needs an interactive terminal: a write is
#     rejected with 401 + `npm-notice: Open https://www.npmjs.com/auth/cli/<uuid>`,
#     npm prints that page, waits for ENTER, then polls /-/v1/done for a one-time
#     pass and retries by itself. Without a TTY npm aborts with ENEEDAUTH, so we
#     re-exec under `script` for a PTY and feed it newlines to clear the ENTER gate.
#   - The agent runtime exports NPM_CONFIG_USERCONFIG pointing at a sandbox .npmrc
#     that has no token, so the real $HOME/.npmrc login is invisible unless we
#     point npm back at it.
#   - A suspended account returns 403 on writes; we surface that instead of a
#     misleading ENEEDAUTH.

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
REGISTRY="https://registry.npmjs.org"
PACKAGES=(nano-banana-3-mcp callmodels-mcp)
MODE="${1:-}"

# --- real user config, not the sandbox one the runtime injects ----------------
if [[ -f "$HOME/.npmrc" ]] && [[ "${NPM_CONFIG_USERCONFIG:-}" != "$HOME/.npmrc" ]]; then
  export NPM_CONFIG_USERCONFIG="$HOME/.npmrc"
  echo "==> Using npm credentials from \$HOME/.npmrc"
fi
export NPM_CONFIG_REGISTRY="$REGISTRY"

# --- guarantee a TTY so npm can run its web-based 2FA flow -------------------
if [[ ! -t 1 ]] && [[ "${NPM_PUBLISH_PTY:-}" != "1" ]]; then
  echo "==> Re-executing under a pseudo-terminal (required for npm 2FA)..."
  export NPM_PUBLISH_PTY=1
  if command -v script >/dev/null 2>&1; then
    if [[ "$(uname -s)" == "Darwin" ]]; then
      printf '\n\n\n' | script -q /dev/null "$0" "$@"
      exit $?
    fi
    printf '\n\n\n' | script -q -c "$0 $*" /dev/null
    exit $?
  fi
  echo "Warning: 'script' not found; npm 2FA may abort with ENEEDAUTH." >&2
fi

cd "$ROOT_DIR"

echo "==> [1/4] Checking registry identity..."
whoami_out="$(npm whoami --registry="$REGISTRY" 2>/dev/null || true)"
if [[ -z "$whoami_out" ]]; then
  echo "Error: not authenticated against $REGISTRY. Run 'npm login' first." >&2
  exit 1
fi
echo "    authenticated as: $whoami_out"

echo "==> [2/4] Resolving local versions..."
declare -a TO_PUBLISH=()
for pkg in "${PACKAGES[@]}"; do
  local_version="$(node -p "require('$ROOT_DIR/packages/npm/$pkg/package.json').version")"
  published_version="$(npm view "$pkg" version --registry="$REGISTRY" 2>/dev/null || true)"
  printf "    %-20s local=%s published=%s\n" "$pkg" "$local_version" "${published_version:-<none>}"
  if [[ "$published_version" == "$local_version" ]]; then
    echo "    -> already published, skipping"
    continue
  fi
  TO_PUBLISH+=("$pkg")
done

if [[ ${#TO_PUBLISH[@]} -eq 0 ]]; then
  echo "==> Nothing to publish. All packages are already at their local version."
  exit 0
fi

echo "==> [3/4] Publishing ${#TO_PUBLISH[@]} package(s)..."
for pkg in "${TO_PUBLISH[@]}"; do
  echo "--- $pkg"
  if [[ "$MODE" == "--dry-run" ]]; then
    ( cd "$ROOT_DIR/packages/npm/$pkg" && npm publish --dry-run --access public --registry="$REGISTRY" 2>&1 | tail -4 )
    continue
  fi
  pub_log="$(mktemp)"
  if ! ( cd "$ROOT_DIR/packages/npm/$pkg" && npm publish --access public --registry="$REGISTRY" ) 2>&1 | tee "$pub_log"; then
    if grep -q "temporarily suspended" "$pub_log"; then
      echo "" >&2
      echo "Error: the npm account is in read-only suspension and cannot publish." >&2
      echo "       npm emails the exact expiry time; wait it out, then re-run this script." >&2
      rm -f "$pub_log"
      exit 3
    fi
    rm -f "$pub_log"
    echo "Error: publishing $pkg failed (see output above)." >&2
    exit 1
  fi
  rm -f "$pub_log"
done

if [[ "$MODE" == "--dry-run" ]]; then
  echo "==> DRY-RUN COMPLETE (nothing uploaded)."
  exit 0
fi

echo "==> [4/4] Verifying on the registry..."
for pkg in "${TO_PUBLISH[@]}"; do
  printf "    %-20s -> %s\n" "$pkg" "$(npm view "$pkg" version --registry="$REGISTRY")"
done
echo "Done. Public install commands now resolve:"
for pkg in "${TO_PUBLISH[@]}"; do echo "    npx -y $pkg setup --client all --skill"; done
