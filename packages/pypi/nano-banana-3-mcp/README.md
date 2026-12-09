# nano-banana-3-mcp — Nano Banana 3 MCP & Transparent UI Asset Skill for Claude, Claude Code, Antigravity & Cursor

Connect **Google Nano Banana 3** (1K / 2K / 4K / native 8K `8192×8192`, free real RGBA transparent-background PNG cutouts, 15 aspect ratios including `4:1` & `8:1`, `mask_url` region editing, and prompt-free 1–14 image batch upscaling) to **Claude**, **Claude Code**, **Google Antigravity**, **Cursor**, and **Codex** in 10 seconds—with **no Google Cloud billing card**, **0% top-up fees**, and **15 Free Starter Credits** on first OAuth 2.1 sign-in.

- **Remote Streamable HTTP MCP:** `https://mcp.callmodels.dev/mcp` (Official MCP Registry: `dev.callmodels/mcp`)
- **Claude & Claude Code Setup + `.zip` Skill:** [callmodels.dev/docs/integrations/claude](https://callmodels.dev/docs/integrations/claude)
- **Google Antigravity Native Plugin Guide:** [callmodels.dev/docs/integrations/antigravity](https://callmodels.dev/docs/integrations/antigravity)
- **Nano Banana 3 API Pricing Calculator:** [callmodels.dev/models/nano-banana-3#pricing](https://callmodels.dev/models/nano-banana-3#pricing)
- **0% Top-Up Fee & 30-Day CDN URL Comparison vs. OpenRouter:** [callmodels.dev/compare/openrouter-alternatives](https://callmodels.dev/compare/openrouter-alternatives)

---

## Quick Start (Zero Dependencies · Python >= 3.10 · `uvx` or `pipx`)

### 1. Auto-Configure Claude Code, Cursor, Antigravity & Windsurf + Install UI Asset Skill

```bash
uvx nano-banana-3-mcp setup --client all --skill
```

- **Claude.ai Web & Claude Desktop:** Click **[Add Callmodels to Claude](https://claude.ai/customize/connectors?modal=add-custom-connector&connectorName=Callmodels&connectorUrl=https%3A%2F%2Fmcp.callmodels.dev%2Fmcp)** and upload **[`nano-banana-ui-assets.zip`](https://callmodels.dev/skills/nano-banana-ui-assets/skill.zip)** under `Settings -> Customize -> Skills -> Upload Skill`.
- **Google Antigravity 2.0:** `agy plugin install https://github.com/callmodels/mcp-plugin`
- **Claude Code:** `/plugin marketplace add callmodels/mcp-plugin` then `/plugin install callmodels@callmodels`

### 2. Local Loopback OAuth 2.1 Login + Stdio Bridge

Starter-trial accounts (`15 Free Starter Credits` = **3 free 1K** or **2 free 2K** transparent PNGs) require interactive OAuth 2.1 rather than a static `sk-` key (`402 trial_interactive_only`):

```bash
# Authenticate via browser Google OAuth 2.1 + PKCE S256 (0600 ~/.callmodels/mcp-credentials.json):
uvx nano-banana-3-mcp login

# Check live Credit balance:
uvx nano-banana-3-mcp status
```

For stdio-only MCP configs (`claude_desktop_config.json`):

```json
{
  "mcpServers": {
    "callmodels": {
      "command": "uvx",
      "args": ["nano-banana-3-mcp"]
    }
  }
}
```

## License

MIT — [Callmodels](https://callmodels.dev) (`support@callmodels.dev`)
