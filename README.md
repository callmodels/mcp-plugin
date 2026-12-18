# Callmodels MCP Plugin & Studio Skills

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-callmodels-mcp-plugin-a9ba78ed/badge.svg)](https://www.tensorblock.co/mcp/servers/github-callmodels-mcp-plugin-a9ba78ed)

<p align="left">
  <img src="assets/callmodels-icon.png" alt="Callmodels" width="64" height="64" />
</p>

**One pay-as-you-go balance across AI assistants, browser Web Studio, and unified REST API.**

This repository provides the official public client manifests and companion agent skills for the hosted **Callmodels Remote MCP Server** (`https://mcp.callmodels.dev/mcp`), exposing **55 public model IDs across 20 curated commercial families**. Connect once via Google OAuth 2.1—no API keys to copy, no local server dependencies to build, and no monthly subscriptions. Eligible new Google accounts receive **15 Free Starter Credits** on first browser OAuth connect (no card required; shared across interactive OAuth MCP and Web Studio, up to 8 Credits/task), and your first `$10+` top-up grants **1,000 + 50 Bonus = 1,050 Credits** (unlocking 4K/8K, flagship video, batch runs, and headless `Bearer sk-` API).

- **Official MCP Registry ID:** `dev.callmodels/mcp`
- **Remote MCP Endpoint:** `https://mcp.callmodels.dev/mcp` (Streamable HTTP `2025-06-18` / `2025-03-26` / `2024-11-05` · OAuth 2.1 + PKCE S256)
- **Interactive Setup & Docs:** [callmodels.dev/mcp](https://callmodels.dev/mcp) · [callmodels.dev/docs/mcp](https://callmodels.dev/docs/mcp)
- **Browser Web Studio (Zero-Config Fallback):** [callmodels.dev/models](https://callmodels.dev/models)

---

## Why Callmodels MCP?

- **20 Curated Flagship Commercial Families (55 Public IDs):** Generate up to 8K & native transparent PNG studio visuals (`Nano Banana 3 & 3 Upscale`, `Nano Banana Pro / 2.1`, `GPT Image 2.6`, `Seedream 5.5`, `Grok Imagine Image 2.0`), synced-audio cinema video up to 45s (`Alibaba Happy Wan 1.0 & Prime`, `Sand AI MAGI-2`, `BytePlus Seedance 2.5`, `xAI Grok Imagine Video 1.5`), all-in-one audio (`Seed Audio 1.5` 6-speaker dialogue + SRT subtitles, video scoring, 30-language video dubbing & 6-stem separation; `Seed Audio 1.0` 1–3 speaker dialogue), zero-shot cloned speech (`IndexTTS 2.0`), and full vocal/instrumental songs (`Suno V6`).
- **Upfront Price Quotes & Spend Locks:** Every paid generation previews exact Credits (`estimate_cost`) and issues a single-use cryptographic `quote_token` so an agent can never loop or surprise-bill your wallet. Failed or timed-out tasks always settle at **`$0` (`0 Credits`)**.
- **Web Chat + Local CLI Reference Uploads (`0 Credits`):** `prepare_upload` returns both a 15-minute zero-login **browser drag-and-drop page** (for Claude Web & ChatGPT Web, up to 50 MB) and one-line `curl` / PowerShell commands (for Codex, Claude Code, Cursor, Antigravity & Gemini CLI).
- **30-Day Signed Result Links & Same-Wallet Web Studio:** Every output returns a 30-day HTTPS link on `files.callmodels.dev` ready for zero-copy multimodal chaining—and whenever your chat assistant hits usage limits, you can keep working in the browser [Web Studio](https://callmodels.dev/models) on the exact same balance (`15 Free Starter Credits` on OAuth connect; `$10` min top-up, `$1 = 100 Credits`, first `$10+` top-up yields `1,050 Credits`, never expires, `0` per-seat fees).

---

## Quick Setup by Client

### 1. Claude (Web & Desktop — OAuth Connector + `.zip` Skill)

Click to open Claude Connectors with the name and URL pre-filled, then approve via browser OAuth 2.1 (`15 Free Starter Credits` for eligible new Google accounts):

- **[Add Callmodels to Claude](https://claude.ai/customize/connectors?modal=add-custom-connector&connectorName=Callmodels&connectorUrl=https%3A%2F%2Fmcp.callmodels.dev%2Fmcp)**
- **Optional UI Asset Skill (`.zip`):** Download **[`nano-banana-ui-assets.zip`](https://callmodels.dev/skills/nano-banana-ui-assets/skill.zip)** and upload it under **Claude Settings -> Customize -> Skills -> Upload Skill** so Claude generates crisp transparent-background RGBA PNG UI icons and 8K cutouts automatically.
- **Full Claude & Claude Code Guide:** [callmodels.dev/docs/integrations/claude](https://callmodels.dev/docs/integrations/claude)

Or add manually under **Settings -> Connectors -> Add custom connector** with URL `https://mcp.callmodels.dev/mcp`.

### 2. Claude Code (MCP + 4 Studio Skills Bundle)

Install the full plugin (adds both the remote MCP server and all **4** studio workflow skills including `nano-banana-ui-assets`):

```text
/plugin marketplace add callmodels/mcp-plugin
/plugin install callmodels@callmodels
```

Then run `/mcp` inside Claude Code, select `callmodels`, and complete browser OAuth sign-in.

*(MCP-only one-liner without plugin skills: `claude mcp add --transport http --scope user callmodels https://mcp.callmodels.dev/mcp`)*

### 3. OpenAI Codex (CLI & App)

Add the remote MCP server and sign in via browser OAuth:

```bash
codex mcp add callmodels --url https://mcp.callmodels.dev/mcp
codex mcp login callmodels
```

Or install the full plugin bundle (remote MCP + companion skills):

```bash
codex plugin marketplace add callmodels/mcp-plugin
codex plugin add callmodels@callmodels
```

### 4. ChatGPT (Web & Desktop Connectors)

Open **[ChatGPT Connectors](https://chatgpt.com/plugins)** (**Settings -> Connectors -> Create**), set Name to `Callmodels`, paste `https://mcp.callmodels.dev/mcp`, keep **OAuth** selected, and authorize in the browser popup.

### 5. Cursor

- **[One-Click Install in Cursor](https://cursor.com/install-mcp?name=callmodels&config=eyJ1cmwiOiJodHRwczovL21jcC5jYWxsbW9kZWxzLmRldi9tY3AifQ==)** — then click **Connect** next to `callmodels` in Cursor MCP settings to complete browser sign-in.

Or merge into `~/.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "callmodels": {
      "url": "https://mcp.callmodels.dev/mcp"
    }
  }
}
```

### 6. Google Antigravity & Gemini CLI

Install the native **Google Antigravity 2.0** plugin bundle (registers `mcp_config.json`, all 4 `skills/*/SKILL.md`, `rules/callmodels-mcp.md`, and 3 Nano Banana 3 starter prompt chips in one command):

```bash
agy plugin install https://github.com/callmodels/mcp-plugin
```

Or add `callmodels` directly to `~/.gemini/config/mcp_config.json` (both local Antigravity and cloud `antigravity.google` Remote Agent OAuth callbacks are pre-whitelisted) and click **Connect** in the MCP Servers panel:

```json
{
  "mcpServers": {
    "callmodels": {
      "url": "https://mcp.callmodels.dev/mcp"
    }
  }
}
```

- **Full Antigravity Guide (Quota Wall, Native 8K & Production API):** [callmodels.dev/docs/integrations/antigravity](https://callmodels.dev/docs/integrations/antigravity)

For **Google Gemini CLI**, install as a native extension:

```bash
gemini extensions install https://github.com/callmodels/mcp-plugin
```

*(Or register MCP-only via `gemini mcp add --transport http callmodels https://mcp.callmodels.dev/mcp`.)* Then run `/mcp auth callmodels` inside Gemini CLI to authorize via browser OAuth 2.1.

### 7. Optional Local CLI Auto-Setup & Stdio OAuth 2.1 Bridge (`npx` / `uvx`)

If you prefer a one-line local configurator or run a stdio-only MCP client, use the zero-dependency CLI packages (supports local loopback OAuth 2.1 `login` so starter-trial accounts never hit `402 trial_interactive_only`):

```bash
# Configure Claude, Claude Code, Cursor, Antigravity & Windsurf + install UI Asset Skill:
npx -y nano-banana-3-mcp setup --client all --skill
# (or via Python: uvx nano-banana-mcp setup --client all --skill)

# Local loopback OAuth 2.1 login (claims 15 Free Starter Credits without a static sk- key):
npx -y nano-banana-3-mcp login
```

<details>
<summary><strong>Other MCP Clients (VS Code, Windsurf, Cline) & Headless CI Bearer Keys</strong></summary>

For any Streamable HTTP MCP client, register `https://mcp.callmodels.dev/mcp` with OAuth 2.1 enabled:

```json
{
  "mcpServers": {
    "callmodels": {
      "type": "streamableHttp",
      "url": "https://mcp.callmodels.dev/mcp"
    }
  }
}
```

For non-interactive backend scripts or CI environments without a browser, create a scoped `sk-...` key (with optional daily and per-task Credit caps) at [callmodels.dev/console/api-keys](https://callmodels.dev/console/api-keys) and pass it strictly in the HTTP header `Authorization: Bearer sk-...` (passing credentials in URL query parameters is rejected with `400 token_in_url_forbidden` per RFC 6750 §2.3).

</details>

---

## Companion Agent Skills (`skills/`)

Install the companion skills standalone into any agent environment (`~/.agents/skills`, `~/.claude/skills`, etc.) via:

```bash
npx skills add callmodels/mcp-plugin -g -y
```

| Skill | What It Teaches Your Assistant |
| :--- | :--- |
| **[`callmodels-studio`](skills/callmodels-studio/SKILL.md)** | 20-family (55 public ID) model selection guide, exact tiered Credit quoting (`estimate_cost` + `quote_token`), zero-base64 reference uploads, and zero-copy 30-day URL chaining. |
| **[`nano-banana-ui-assets`](skills/nano-banana-ui-assets/SKILL.md)** ([`.zip`](https://callmodels.dev/skills/nano-banana-ui-assets/skill.zip)) | Frontend UI asset kit for Claude, Claude Code & Antigravity: isolated transparent RGBA PNG cutouts (`1 asset/call`, `background: "transparent"` `+$0`), `./public/` auto-save via `local_save_commands`, and clean semantic `<svg>` / React authoring. |
| **[`podcast-and-drama-audio`](skills/podcast-and-drama-audio/SKILL.md)** | Produce 2–6 speaker podcasts and short-drama scenes on `Seed Audio 1.5` (up to 6 min / 6 voices + SRT/JSONL subtitles & built-in SFX/BGM) or `Seed Audio 1.0` (1–3 voices), paired with optional `Suno V6` BGM and `Nano Banana Pro` cover art. |
| **[`product-visual-and-video`](skills/product-visual-and-video/SKILL.md)** | E-commerce & launch workflow: lock product typography or transparent-PNG / 8K masters on `Nano Banana 3` (`& 3 Upscale`) or `Nano Banana Pro`, then zero-copy animate into synced-audio `Happy Wan 1.0 / Prime`, `MAGI-2`, `Seedance 2.5`, or `Grok Imagine Video 1.5` video. |

---

## Live Model Lineup & Starting Rates (`$1.00 = 100 Credits`)

Connecting and calling read/upload/estimate tools (`get_balance`, `list_models`, `get_model`, `estimate_cost`, `prepare_upload`, `get_task`) is **100% free (`0 Credits`)**. Eligible new Google accounts receive **15 Free Starter Credits** upon OAuth connect, and paid top-ups draw from a non-expiring Callmodels balance (from `$10`; first `$10+` top-up yields `1,050 Credits`):

| Modality | Model Family | IDs | Highlights | Starting Rate |
| :--- | :--- | :---: | :--- | :--- |
| **Image** | **Google Nano Banana 3** (`& 3 Upscale`) | 2 | 1K–8K studio generation, native transparent RGBA PNG (`+$0`), 15 ratios (`4:1`/`8:1`), up to 14 combined refs/mask (`$0.0020/img`); batch 1–14 image 2K/4K/8K upscaling | `$0.0500 / img` (1K) · Upscale `$0.0600` (2K) |
| **Image** | **Google Nano Banana Pro** | 1 | Native 1K/2K/4K studio visuals, sharp label text, 1–14 refs (`$0` ref fee) | `$0.0390 / img` (1K/2K) |
| **Image** | **Google Nano Banana 2.1** | 1 | Fast 1K–4K generation, 14 ratios incl. `4:1` & `8:1`, 1–14 refs included | `$0.0220 / img` (1K) |
| **Image** | **OpenAI GPT Image 2.6 Flare** | 1 | Fast token-metered generation, `mask_url` inpainting, transparent PNG & animated GIFs (up to 16 refs) | `~$0.0139 / img` est. |
| **Image** | **OpenAI GPT Image 2.6 Sunburst** | 1 | High-detail 4K studio typography, materials & multi-reference composition (up to 16 refs) | `~$0.0139 / img` est. |
| **Image** | **BytePlus Seedream 5.5** | 1 | Deterministic flat-rate photography & transparent PNG cutouts (`1.5K` = `1K` rate) | `$0.0200 / img` (1K/1.5K) |
| **Image** | **xAI Grok Imagine Image 2.0** | 1 | Cinematic lighting, mobile `9:19.5`/`9:20`, `n=1..10` batch variants | `$0.0375 / img` (1K low) |
| **Video** | **Alibaba Happy Wan 1.0** | 5 | 5 modes (T2V, I2V, R2V, Edit, Extend), **2–45s** or `duration: -1`, 480p–1080p, free synced audio, up to 50 img + 10 vid + 10 audio refs | `$0.0540 / s` (480p) |
| **Video** | **Alibaba Happy Wan 1.0 Prime** | 5 | Flagship 5-mode cinema quality & physics, **2–45s**, free synced audio; input reference videos billed at **0.6×** on R2V/Edit/Extend | `$0.0810 / s` (480p) |
| **Video** | **Sand AI MAGI-2** | 3 | 3 modes (T2V, I2V, R2V), 4–30s native 1080p cinema with free synced audio & up to 20 multimodal refs (`$0` ref surcharge) | `$0.1000 / s` (1080p) |
| **Video** | **BytePlus Seedance 2.5** | 6 | 4–30s up to 4K across 6 modes (T2V, I2V, R2V, Edit, Extend, Draft) + free synced audio | `$0.1264 / s` (480p) |
| **Video** | **BytePlus Seedance 2.5 Flash** | 5 | High-speed 4–30s 480p/720p narrative clips across 5 modes with free synced audio | `$0.0830 / s` (480p) |
| **Video** | **BytePlus Seedance 2.0** (`Fast` & `Standard`) | 6 | `Fast` economy 480p/720p & `Standard` native `1080p` / `4k` (4–15s + synced audio) | `$0.0498 / s` (Fast 480p) |
| **Video** | **xAI Grok Imagine Video 1.5** | 3 | 1–15s clips with native synced audio & up to 14 ref images (`$0` ref fee) | `$0.0180 / s` (480p) |
| **Video** | **BytePlus Seedance 2.0 Mini** | 3 | Fast storyboard & preview clips (4–15s) with synced audio across T2V, I2V & R2V | `$0.0226 / s` (480p) |
| **Video** | **BytePlus Seedance 1.0 Pro Fast** | 2 | Lightweight 2–12s silent T2V & I2V storyboarding and layout testing | `$0.0110 / s` (480p) |
| **Audio** | **BytePlus Seed Audio 1.5** (4-Mode Suite) | 4 | Up to 6-min / 6-voice speech+SFX+BGM & SRT/JSONL (`$0.0015/s`), video-to-audio (`$0.0090/s`), 30-lang video dubbing (`$0.0060/s`) & 6-stem split (`$0.0005/s/stem`) | `$0.0015 / s` (Speech) |
| **Audio** | **BytePlus Seed Audio 1.0** | 1 | Native 1–3 speaker podcast & drama dialogue (`@audio1..3`), 288 presets + WAV/MP3 cloning | `$0.0045 / s` (`5s` min) |
| **Audio** | **IndexTeam IndexTTS 2.0** | 1 | Zero-shot 24 kHz WAV voice cloning from 3–30s sample + 9 emotion presets | `$0.0012 / s` (`5s` min) |
| **Music** | **Suno V6** (`v6` / `mini` / `wild`) | 3 | Up to **2 full vocal or instrumental songs** + cover art & lyrics per call | `$0.0700 / call` (`2 songs`) |

Full live rate schedule and interactive cost calculator: [callmodels.dev/pricing](https://callmodels.dev/pricing) · [Nano Banana 3 Pricing Calculator](https://callmodels.dev/models/nano-banana-3#pricing) · [0% Fee & CDN URL Comparison vs. OpenRouter](https://callmodels.dev/compare/openrouter-alternatives)

---

## 12 Focused MCP Tools

| Tool | Scope | Cost | Description |
| :--- | :--- | :--- | :--- |
| `list_models` | `models:read` | `0 Credits` | Search and filter all 55 live image, video, dialogue, dubbing, voice, and music models |
| `get_model` | `models:read` | `0 Credits` | Inspect exact JSON Schema parameters, preset voices, and tiered Credit rates |
| `estimate_cost` | `models:read` | `0 Credits` | Preview exact/hold Credits (single or `1..20` batch) and mint a 24h single-submission `quote_token` |
| `generate_image` | `tasks:write` | Metered | Generate, edit, or upscale commercial images up to 8K & transparent PNG (`Nano Banana 3 / 3 Upscale / Pro / 2.1`, `GPT Image 2.6`, `Seedream 5.5`, `Grok`) |
| `generate_video` | `tasks:write` | Metered | Render text/image/reference-to-video, edit, extend, or upgrade drafts (`Happy Wan 1.0 / Prime` up to 45s, `MAGI-2`, `Seedance`, `Grok Video 1.5`) |
| `generate_audio` | `tasks:write` | Metered | Speech/SFX/BGM + SRT, video scoring, 30-lang video dubbing & stem separation (`seed-audio-1.5*`), 1–3 speaker dialogue (`seed-audio-1.0`), voice cloning (`indextts-2.0`), or 2 full songs/call (`suno-v6`) |
| `get_task` | `tasks:read` | `0 Credits` | Inline-poll `task_id` or up to 50 `task_ids` (`wait_seconds` up to 25s) for 30-day signed result URLs |
| `list_tasks` | `tasks:read` | `0 Credits` | Browse cursor-paginated task history by status, modality, model, or channel |
| `get_balance` | `credits:read` | `0 Credits` | Check wallet available/held Credits plus sub-key daily and per-task Credit caps |
| `upload_file` | `uploads:write` | `0 Credits` | Ingest `base64_data` (<= 10 MB) or a public HTTPS `source_url` with 48h SHA-256 deduplication |
| `prepare_upload` | `uploads:write` | `0 Credits` | Mint 15m zero-key browser drag-and-drop URL + CLI `curl`/PowerShell upload commands (<= 50 MB) |
| `get_upload` | `uploads:write` | `0 Credits` | Check browser upload status and retrieve verified 24h reference URLs + media duration |

---

## Links & Support

- **Website:** [https://callmodels.dev](https://callmodels.dev)
- **Integration Guides:** [Claude & Claude Code](https://callmodels.dev/docs/integrations/claude) · [Google Antigravity](https://callmodels.dev/docs/integrations/antigravity) · [OpenRouter Alternative & Fee Comparison](https://callmodels.dev/compare/openrouter-alternatives)
- **MCP Guide (Machine-Readable):** [https://callmodels.dev/mcp-guide.md](https://callmodels.dev/mcp-guide.md)
- **Hosted Skill Playbooks:** [callmodels-studio](https://callmodels.dev/skills/callmodels-studio/SKILL.md) · [nano-banana-ui-assets](https://callmodels.dev/skills/nano-banana-ui-assets/SKILL.md) ([.zip](https://callmodels.dev/skills/nano-banana-ui-assets/skill.zip)) · [podcast-and-drama-audio](https://callmodels.dev/skills/podcast-and-drama-audio/SKILL.md) · [product-visual-and-video](https://callmodels.dev/skills/product-visual-and-video/SKILL.md)
- **Full LLM Context:** [https://callmodels.dev/llms-full.txt](https://callmodels.dev/llms-full.txt)
- **Privacy & Terms:** [Privacy Policy](https://callmodels.dev/privacy) · [Terms of Service](https://callmodels.dev/terms)
- **Support:** `support@callmodels.dev` · [callmodels.dev/contact](https://callmodels.dev/contact)

## License

[MIT](LICENSE)
