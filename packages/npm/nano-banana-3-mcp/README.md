# nano-banana-3-mcp — Nano Banana 3 MCP & Transparent UI Asset Skill for Claude, Claude Code, Antigravity & Cursor

Connect **Google Nano Banana 3** (1K / 2K / 4K / native 8K `8192×8192`, free real RGBA transparent-background PNG cutouts, 15 aspect ratios including `4:1` & `8:1`, `mask_url` region editing, and prompt-free 1–14 image batch upscaling) to **Claude**, **Claude Code**, **Google Antigravity**, **Cursor**, **Codex**, and **Windsurf** in 10 seconds—with **no Google Cloud billing card**, **0% top-up fees**, and **15 Free Starter Credits** on first OAuth 2.1 sign-in.

- **Remote Streamable HTTP MCP:** `https://mcp.callmodels.dev/mcp` (Official MCP Registry: `dev.callmodels/mcp`)
- **Claude & Claude Code Setup + `.zip` Skill:** [callmodels.dev/docs/integrations/claude](https://callmodels.dev/docs/integrations/claude)
- **Google Antigravity Native Plugin Guide:** [callmodels.dev/docs/integrations/antigravity](https://callmodels.dev/docs/integrations/antigravity)
- **Nano Banana 3 API Pricing Calculator:** [callmodels.dev/models/nano-banana-3#pricing](https://callmodels.dev/models/nano-banana-3#pricing)
- **0% Top-Up Fee & 30-Day CDN URL Comparison vs. OpenRouter:** [callmodels.dev/compare/openrouter-alternatives](https://callmodels.dev/compare/openrouter-alternatives)

---

## Quick Start (Zero Dependencies · Node >= 18)

### Option 1 — Auto-Configure Your IDE + Install the Transparent UI Asset Skill (`SKILL.md`)

```bash
# Safely merges https://mcp.callmodels.dev/mcp into Claude Code, Cursor, Antigravity & Windsurf
# and installs the official nano-banana-ui-assets SKILL.md into your workspace:
npx -y nano-banana-3-mcp setup --client all --skill
```

- **Using Claude.ai Web or Claude Desktop?** Click **[Add Callmodels to Claude](https://claude.ai/customize/connectors?modal=add-custom-connector&connectorName=Callmodels&connectorUrl=https%3A%2F%2Fmcp.callmodels.dev%2Fmcp)** and upload **[`nano-banana-ui-assets.zip`](https://callmodels.dev/skills/nano-banana-ui-assets/skill.zip)** under `Settings -> Customize -> Skills -> Upload Skill`.
- **Using Google Antigravity 2.0?** Run `agy plugin install https://github.com/callmodels/mcp-plugin`.
- **Using Claude Code?** Run `/plugin marketplace add callmodels/mcp-plugin` and `/plugin install callmodels@callmodels`.

### Option 2 — Local Loopback OAuth 2.1 Login + Stdio MCP Bridge

Unfunded starter-trial accounts (`15 Free Starter Credits` = **3 free 1K** or **2 free 2K** transparent PNGs) require interactive OAuth 2.1 (`cm_mcp_...` session) rather than a static `sk-` key (`402 trial_interactive_only`). This package handles RFC 8252 loopback OAuth 2.1 + PKCE S256 natively:

```bash
# Sign in once via browser Google OAuth 2.1 (stores 0600 credentials in ~/.callmodels/mcp-credentials.json):
npx -y nano-banana-3-mcp login

# Check active Credit balance:
npx -y nano-banana-3-mcp status
```

For stdio-only MCP hosts (`claude_desktop_config.json`), add:

```json
{
  "mcpServers": {
    "callmodels": {
      "command": "npx",
      "args": ["-y", "nano-banana-3-mcp"]
    }
  }
}
```

*(Headless CI / funded backend environments can also pass `CALLMODELS_API_KEY=sk-...` after a `$10+` first top-up at [callmodels.dev/console/api-keys](https://callmodels.dev/console/api-keys).)*

---

## Why Developers Switch from Direct GCP & OpenRouter

| Benchmark | Google Gemini Direct (GCP) | OpenRouter `/chat/completions` | **Callmodels (`mcp.callmodels.dev`)** |
| :--- | :--- | :--- | :--- |
| **Free test tier** | None (mandatory GCP billing card + IAM) | None for commercial image models | **15 Free Starter Credits** via Google OAuth 2.1 (3×1K or 2×2K PNGs, no card) |
| **`$10` real bill** | Base image tokens **+ `$7.50/1M` thinking tokens (`+28%–63%` surprise overhead)** | **`$10.80` charged (`5.5%` / `$0.80` min top-up fee)** + 365-day credit expiry | **`$10.00` charged (`0%` fee) = `1,050 Credits`** on 1st top-up, never expires, `$0` on failure |
| **Delivery format** | Raw inline bytes (DIY bucket upload) | **~9.65 MB inline Base64 JSON** (crashes IDE context & n8n memory) | **`< 1 KB` JSON + 30-day `files.callmodels.dev` CDN URL** & `./public/` save command |
| **Same-wallet models** | Google models only | Text LLMs + chat-wrapped images | **55 public IDs / 20 families**: `Nano Banana Pro` (`$0.039` 2K, **-71%**), 45s synced video, 30-lang dubbing & `Suno V6` |

## License

MIT — [Callmodels](https://callmodels.dev) (`support@callmodels.dev`)
