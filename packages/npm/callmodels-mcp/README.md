# callmodels-mcp — Official Multimodal MCP CLI & Skills for Claude, Claude Code, Antigravity & Cursor

Official zero-dependency CLI configurator, local loopback OAuth 2.1 login helper, and Stdio-to-HTTPS bridge for **Callmodels Remote MCP** (`https://mcp.callmodels.dev/mcp`, Registry ID: `dev.callmodels/mcp`)—exposing **55 public commercial model IDs across 20 curated families** on one non-expiring pay-as-you-go balance (`15 Free Starter Credits` on first OAuth sign-in with no card; first `$10` top-up = `1,050 Credits`, `0%` fee, `$0` on failed runs).

- **Claude & Claude Code Setup + `.zip` Skill:** [callmodels.dev/docs/integrations/claude](https://callmodels.dev/docs/integrations/claude)
- **Google Antigravity Native Plugin Guide:** [callmodels.dev/docs/integrations/antigravity](https://callmodels.dev/docs/integrations/antigravity)
- **Nano Banana 3 Pricing Calculator:** [callmodels.dev/models/nano-banana-3#pricing](https://callmodels.dev/models/nano-banana-3#pricing)
- **0% Top-Up Fee & 30-Day CDN URL Comparison vs. OpenRouter:** [callmodels.dev/compare/openrouter-alternatives](https://callmodels.dev/compare/openrouter-alternatives)

---

## Commands

```bash
# 1. Auto-configure Claude Code, Cursor, Google Antigravity & Windsurf + install UI Asset Skill:
npx -y callmodels-mcp setup --client all --skill

# 2. Local loopback OAuth 2.1 login (claims 15 Free Starter Credits without hitting 402 trial_interactive_only):
npx -y callmodels-mcp login

# 3. Check active Credit balance:
npx -y callmodels-mcp status

# 4. Run as an MCP Stdio <-> Streamable HTTP bridge:
npx -y callmodels-mcp
```

## Live Multimodal Coverage (55 Public Model IDs · 20 Families)

- **1K–8K & Transparent PNG Studio Images:** `Google Nano Banana 3 & 3 Upscale` (from `$0.0500/img`, transparent PNG `+$0`, 1–14 image batch upscale), `Nano Banana Pro` (`$0.0390` 2K, **-71% vs. Google**), `Nano Banana 2.1`, `OpenAI GPT Image 2.6 Flare & Sunburst`, `BytePlus Seedream 5.5`, `xAI Grok Imagine Image 2.0`.
- **Up to 45s Synced-Audio Cinema Video:** `Alibaba Happy Wan 1.0 & Prime` (2–45s + video edit/extend), `Sand AI MAGI-2` (1080p + 20 multimodal refs), `BytePlus Seedance 2.5 / Flash / 2.0 / Mini / 1.0`, `xAI Grok Imagine Video 1.5` (**-75%–78% vs. xAI**).
- **Dialogue, 30-Language Dubbing, Voice Cloning & Full Songs:** `BytePlus Seed Audio 1.5` (6-speaker dialogue + SRT, video scoring, 30-lang video dubbing, 6-stem split), `Seed Audio 1.0`, `IndexTTS 2.0` (`$0.0012/s`), `Suno V6` (`$0.0700` for up to 2 full songs).

## License

MIT — [Callmodels](https://callmodels.dev) (`support@callmodels.dev`)
