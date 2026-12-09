#!/usr/bin/env bash
set -euo pipefail

# Helper to validate (default --dry-run) or bump server.json -> 1.1.0 and publish
# dev.callmodels/mcp@1.1.0 to the official MCP Registry (registry.modelcontextprotocol.io)
# once git changes are pushed.
#
# Usage:
#   ./scripts/publish-mcp-registry.sh              # Dry-run: verifies key + server.json schema
#   ./scripts/publish-mcp-registry.sh --publish    # Updates server.json -> 1.1.0 and publishes live

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
MODE="${1:---dry-run}"
KEY_FILE="${HOME}/.ssh/callmodels_mcp_registry_ed25519.hex"
TARGET_DESC="8K/transparent images (Nano Banana 3), 45s video, dubbing, podcasts & Suno. 15 free Credits."

if [[ ! -f "$KEY_FILE" ]]; then
  echo "Error: Ed25519 key file not found at $KEY_FILE" >&2
  exit 1
fi

if [[ "$MODE" != "--publish" ]]; then
  node -e '
  const fs = require("node:fs");
  const data = JSON.parse(fs.readFileSync(process.argv[1], "utf8"));
  const desc = process.argv[2];
  if (desc.length > 100) throw new Error("Target description > 100 chars: " + desc.length);
  if (data.name !== "dev.callmodels/mcp") throw new Error("Unexpected server.json name: " + data.name);
  console.log("DRY-RUN OK: current server.json v" + data.version + " | target v1.1.0 description (" + desc.length + "/100 chars)");
  console.log("Pass --publish after git push to update server.json and publish dev.callmodels/mcp@1.1.0.");
  ' "$ROOT_DIR/server.json" "$TARGET_DESC"
  exit 0
fi

if ! command -v mcp-publisher >/dev/null 2>&1; then
  echo "Installing mcp-publisher via Homebrew..."
  brew install mcp-publisher
fi

node -e '
const fs = require("node:fs");
const p = process.argv[1];
const desc = process.argv[2];
const data = JSON.parse(fs.readFileSync(p, "utf8"));
data.version = "1.1.0";
data.description = desc;
if (data.description.length > 100) throw new Error("server.json description > 100 chars");
fs.writeFileSync(p, JSON.stringify(data, null, 2) + "\n");
console.log("Updated server.json to v1.1.0 (" + data.description.length + " chars)");
' "$ROOT_DIR/server.json" "$TARGET_DESC"

cd "$ROOT_DIR"
mcp-publisher login http \
  --domain callmodels.dev \
  --private-key "$(tr -d '\r\n' < "$KEY_FILE")"
mcp-publisher publish

curl -fsSL "https://registry.modelcontextprotocol.io/v0/servers?search=callmodels"
