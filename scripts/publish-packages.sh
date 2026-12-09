#!/usr/bin/env bash
set -euo pipefail

# Build, test, and (only when --publish is explicitly passed after npm/PyPI login) publish:
#   - npm  : nano-banana-3-mcp, callmodels-mcp
#   - PyPI : callmodels-mcp, nano-banana-3-mcp
#
# Usage:
#   ./scripts/publish-packages.sh              # Dry-run: runs tests + builds tarballs/wheels into dist/
#   ./scripts/publish-packages.sh --publish    # Publishes all 4 packages to npm & PyPI (requires npm login + UV_PUBLISH_TOKEN)

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
MODE="${1:---dry-run}"

echo "==> [1/4] Syncing shared runtime & building 4 official .zip Skill bundles..."
cp "$ROOT_DIR/packages/npm/nano-banana-3-mcp/src/lib.mjs" "$ROOT_DIR/packages/npm/callmodels-mcp/src/lib.mjs"
sed 's/^DEFAULT_PACKAGE_BIN = "callmodels-mcp"/DEFAULT_PACKAGE_BIN = "nano-banana-3-mcp"/' \
  "$ROOT_DIR/packages/pypi/callmodels-mcp/src/nano_banana_mcp/cli.py" \
  > "$ROOT_DIR/packages/pypi/nano-banana-3-mcp/src/nano_banana_3_mcp/cli.py"
node "$ROOT_DIR/scripts/build-skill-zips.mjs"

echo "==> [2/4] Running automated OAuth 2.1 + setup + stdio bridge test suites..."
node --test "$ROOT_DIR/scripts/test-packages.mjs"
python3 "$ROOT_DIR/scripts/test_pypi_packages.py"

echo "==> [3/4] Packing npm tarballs & building PyPI wheels + sdists into dist/..."
mkdir -p "$ROOT_DIR/dist/npm" "$ROOT_DIR/dist/pypi"
rm -f "$ROOT_DIR/dist/npm/"*.tgz "$ROOT_DIR/dist/pypi/"*

for pkg in nano-banana-3-mcp callmodels-mcp; do
  (cd "$ROOT_DIR/packages/npm/$pkg" && npm pack --pack-destination "$ROOT_DIR/dist/npm")
done

for pypkg in callmodels-mcp nano-banana-3-mcp; do
  uv build "$ROOT_DIR/packages/pypi/$pypkg" --out-dir "$ROOT_DIR/dist/pypi"
done

ls -lh "$ROOT_DIR/dist/skills" "$ROOT_DIR/dist/npm" "$ROOT_DIR/dist/pypi"

if [[ "$MODE" != "--publish" ]]; then
  echo ""
  echo "DRY-RUN COMPLETE: All 4 packages & 4 Skill .zip bundles built and verified locally."
  echo "Once you have registered & signed into npm and PyPI, publish online with:"
  echo "  1) npm login"
  echo "  2) export UV_PUBLISH_TOKEN='pypi-...'"
  echo "  3) $ROOT_DIR/scripts/publish-packages.sh --publish"
  exit 0
fi

echo "==> [4/4] Publishing to npm & PyPI..."

# The local machine defaults to the read-only npmmirror registry, so every npm
# call must pin the real registry explicitly or `npm whoami` fails with ENEEDAUTH.
NPM_REGISTRY="https://registry.npmjs.org"
NPM_PUBLISH_ARGS=(--access public --registry="$NPM_REGISTRY")
# npm accounts with 2FA enabled must supply a one-time password.
if [[ -n "${NPM_OTP:-}" ]]; then
  NPM_PUBLISH_ARGS+=(--otp="$NPM_OTP")
fi

npm whoami --registry="$NPM_REGISTRY" >/dev/null || { echo "Error: Not logged into npm. Run 'npm login' first." >&2; exit 1; }
if [[ -z "${UV_PUBLISH_TOKEN:-}" ]]; then
  echo "Error: UV_PUBLISH_TOKEN is not set. Create a PyPI API token and export UV_PUBLISH_TOKEN='pypi-...'." >&2
  exit 1
fi

for pkg in nano-banana-3-mcp callmodels-mcp; do
  (cd "$ROOT_DIR/packages/npm/$pkg" && npm publish "${NPM_PUBLISH_ARGS[@]}")
done

# Pin the real PyPI upload endpoint: this machine sets UV_DEFAULT_INDEX to a
# mainland mirror, and publishing must never be redirected by mirror config.
uv publish --publish-url https://upload.pypi.org/legacy/ "$ROOT_DIR/dist/pypi/"*
echo "Successfully published nano-banana-3-mcp & callmodels-mcp to npm, and callmodels-mcp & nano-banana-3-mcp to PyPI!"
