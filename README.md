# Callmodels MCP Plugin & Studio Skills

<p align="left">
  <img src="assets/callmodels-icon.png" alt="Callmodels" width="64" height="64" />
</p>

**One pay-as-you-go balance across AI assistants, browser Web Studio, and unified REST API.**

This repository provides the official public client manifests and companion agent skills for the hosted **Callmodels Remote MCP Server** (`https://mcp.callmodels.dev/mcp`). Connect once via browser OAuth 2.1—no API keys to copy, no local server dependencies to build, and no monthly subscriptions.

- **Official MCP Registry ID:** `dev.callmodels/mcp`
- **Remote MCP Endpoint:** `https://mcp.callmodels.dev/mcp` (Streamable HTTP `2025-06-18` / `2025-03-26` · OAuth 2.1 + PKCE S256)
- **Interactive Setup & Docs:** [callmodels.dev/mcp](https://callmodels.dev/mcp) · [callmodels.dev/docs/mcp](https://callmodels.dev/docs/mcp)
- **Browser Web Studio (Zero-Config Fallback):** [callmodels.dev/models](https://callmodels.dev/models)

---

## Why Callmodels MCP?

- **Curated Flagship Commercial Models:** Generate 2K/4K studio images (`Nano Banana Pro / 2.1`, `GPT Image 2.6`, `Seedream 5.5`, `Grok Imagine Image 2.0`), synced-audio cinema video (`Seedance 2.5`, `Grok Imagine Video 1.5`), native 2–3 speaker podcast & short-drama dialogue (`Seed Audio 1.0`), zero-shot cloned speech (`IndexTTS 2.0`), and full vocal/instrumental songs (`Suno V6`).
- **Upfront Price Quotes & Spend Locks:** Every paid generation previews exact Credits (`estimate_cost`) and issues a single-use cryptographic `quote_token` so an agent can never loop or surprise-bill your wallet. Failed or timed-out tasks always settle at **`$0` (`0 Credits`)**.
- **Web Chat + Local CLI Reference Uploads (`0 Credits`):** `prepare_upload` returns both a 15-minute zero-login **browser drag-and-drop page** (for Claude Web & ChatGPT Web) and one-line `curl` / PowerShell commands (for Codex, Claude Code, Cursor & Gemini CLI).
- **30-Day Signed Result Links & Same-Wallet Web Studio:** Every output returns a 30-day HTTPS link on `files.callmodels.dev` ready for zero-copy multimodal chaining—and whenever your chat assistant hits usage limits, you can keep working in the browser [Web Studio](https://callmodels.dev/models) on the exact same balance (`$10` min top-up, `$1 = 100 Credits`, never expires, `0` per-seat fees).

---

## Quick Setup by Client

### 1. Claude (Web & Desktop)

Click to open Claude Connectors with the name and URL pre-filled, then approve via browser OAuth 2.1:

- **[Add Callmodels to Claude](https://claude.ai/customize/connectors?modal=add-custom-connector&connectorName=Callmodels&connectorUrl=https%3A%2F%2Fmcp.callmodels.dev%2Fmcp)**

Or add manually under **Settings -> Connectors -> Add custom connector** with URL `https://mcp.callmodels.dev/mcp`.

### 2. Claude Code (MCP + Studio Skills Bundle)

Install the full plugin (adds both the remote MCP server and all 3 studio workflow skills):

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

### 6. Google Gemini CLI & Antigravity

Install as a native Gemini CLI extension:

```bash
gemini extensions install https://github.com/callmodels/mcp-plugin
```

Then run `/mcp auth callmodels` inside Gemini CLI to authorize via browser OAuth 2.1.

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

For non-interactive backend scripts or CI environments without a browser, create a scoped `sk-...` key (with optional daily and per-task Credit caps) at [callmodels.dev/console/api-keys](https://callmodels.dev/console/api-keys) and pass it strictly in the HTTP header `Authorization: Bearer sk-...` (passing credentials in URL query parameters is rejected per RFC 6750 §2.3).

</details>

---

## Companion Agent Skills (`skills/`)

Install the companion skills standalone into any agent environment (`~/.agents/skills`, `~/.claude/skills`, etc.) via:

```bash
npx skills add callmodels/mcp-plugin -g -y
```

| Skill | What It Teaches Your Assistant |
| :--- | :--- |
| **[`callmodels-studio`](skills/callmodels-studio/SKILL.md)** | 15-family model selection guide, exact tiered Credit quoting (`estimate_cost` + `quote_token`), zero-base64 reference uploads, and zero-copy 30-day URL chaining. |
| **[`podcast-and-drama-audio`](skills/podcast-and-drama-audio/SKILL.md)** | Cast 1–3 preset or cloned voices (`@audio1`..`@audio3`) on `Seed Audio 1.0` to produce natural two-host podcasts and short-drama scenes, paired with optional `Suno V6` BGM and `Nano Banana Pro` cover art. |
| **[`product-visual-and-video`](skills/product-visual-and-video/SKILL.md)** | E-commerce & launch workflow: lock product typography on a `Nano Banana Pro` 2K/4K still first, then zero-copy animate into synced-audio `Seedance 2.5` or `Grok Imagine Video 1.5` video. |

---

## Live Model Lineup & Starting Rates (`$1.00 = 100 Credits`)

Connecting and calling read/upload/estimate tools (`get_balance`, `list_models`, `get_model`, `estimate_cost`, `prepare_upload`, `get_task`) is **100% free (`0 Credits`)**. Paid generation draws from your non-expiring Callmodels balance (from `$10`):

| Modality | Model Family | Highlights | Starting Rate |
| :--- | :--- | :--- | :--- |
| **Image** | **Google Nano Banana Pro** | Native 2K/4K studio visuals, sharp label text, 1–14 refs (`$0` ref fee) | `$0.0390 / img` (2K) |
| **Image** | **Google Nano Banana 2.1** | Fast 1K–4K generation, 14 ratios incl. `4:1` & `8:1`, 1–14 refs included | `$0.0220 / img` (1K) |
| **Image** | **OpenAI GPT Image 2.6** | `Flare` (speed, masks, GIFs) & `Sunburst` (4K studio typography) | `~$0.0139 / img` est. |
| **Image** | **BytePlus Seedream 5.5** | Deterministic flat-rate photography & transparent PNG cutouts (`1.5K` = `1K` rate) | `$0.0200 / img` |
| **Image** | **xAI Grok Imagine Image 2.0** | Cinematic lighting, mobile `9:19.5`/`9:20`, `n=1..10` batch variants | `$0.0375 / img` |
| **Video** | **BytePlus Seedance 2.5** | 4–30s up to 4K across 6 modes (T2V, I2V, R2V, Edit, Extend, Draft) + audio | `$0.1264 / s` |
| **Video** | **BytePlus Seedance 2.5 Flash** | High-speed 4–30s 480p/720p narrative clips with free synced audio | `$0.0830 / s` |
| **Video** | **BytePlus Seedance 2.0** | `Fast` economy 480p/720p & `Standard` native `1080p` / `4k` (4–15s + audio) | `$0.0498 / s` |
| **Video** | **xAI Grok Imagine Video 1.5** | 1–15s clips with native synced audio & up to 14 ref images (`$0` ref fee) | `$0.0180 / s` |
| **Video** | **Seedance 2.0 Mini / 1.0 Pro Fast** | Rapid storyboarding (`2.0 Mini` with audio; `1.0 Pro Fast` 2–12s silent) | `$0.0079–$0.0226 / s` |
| **Audio** | **BytePlus Seed Audio 1.0** | Native 1–3 speaker podcast & drama dialogue (`@audio1..3`), 288 presets + WAV/MP3 cloning | `$0.0045 / s` (`5s` min) |
| **Audio** | **IndexTeam IndexTTS 2.0** | Zero-shot 24 kHz WAV voice cloning from 3–30s sample + 9 emotion presets | `$0.0012 / s` (`5s` min) |
| **Music** | **Suno V6 (`v6` / `mini` / `wild`)** | Up to **2 full vocal or instrumental songs** + cover art & lyrics per call | `$0.0700 / call` (`2 songs`) |

Full live rate schedule and interactive cost calculator: [callmodels.dev/pricing](https://callmodels.dev/pricing)

---

## 12 Focused MCP Tools

| Tool | Scope | Cost | Description |
| :--- | :--- | :--- | :--- |
| `list_models` | `models:read` | `0 Credits` | Search and filter all live image, video, dialogue, voice, and music models |
| `get_model` | `models:read` | `0 Credits` | Inspect exact JSON Schema parameters, preset voices, and tiered Credit rates |
| `estimate_cost` | `models:read` | `0 Credits` | Preview exact/hold Credits and mint a 24h single-submission `quote_token` |
| `generate_image` | `tasks:write` | Metered | Generate or edit studio images (single or `1..20` batch) |
| `generate_video` | `tasks:write` | Metered | Render text/image/reference-to-video, edit, extend, or upgrade drafts |
| `generate_audio` | `tasks:write` | Metered | Synthesize multi-speaker dialogue (`seed-audio-1.0`), cloned speech (`indextts-2.0`), or songs (`suno-v6`) |
| `get_task` | `tasks:read` | `0 Credits` | Inline-poll `task_id` or up to 50 `task_ids` for 30-day signed result URLs |
| `list_tasks` | `tasks:read` | `0 Credits` | Browse cursor-paginated task history by status, modality, or model |
| `get_balance` | `credits:read` | `0 Credits` | Check wallet balance plus sub-key daily and per-task Credit caps |
| `upload_file` | `uploads:write` | `0 Credits` | Ingest a public HTTPS `source_url` (with 48h SHA-256 deduplication) |
| `prepare_upload` | `uploads:write` | `0 Credits` | Mint 15m zero-key browser drag-and-drop URL + CLI `curl`/PowerShell upload commands |
| `get_upload` | `uploads:write` | `0 Credits` | Check browser upload status and retrieve verified 24h reference URLs |

---

## Links & Support

- **Website:** [https://callmodels.dev](https://callmodels.dev)
- **MCP Guide (Machine-Readable):** [https://callmodels.dev/mcp-guide.md](https://callmodels.dev/mcp-guide.md)
- **Hosted Skill Playbooks:** [callmodels-studio](https://callmodels.dev/skills/callmodels-studio/SKILL.md) · [podcast-and-drama-audio](https://callmodels.dev/skills/podcast-and-drama-audio/SKILL.md) · [product-visual-and-video](https://callmodels.dev/skills/product-visual-and-video/SKILL.md)
- **Full LLM Context:** [https://callmodels.dev/llms-full.txt](https://callmodels.dev/llms-full.txt)
- **Privacy & Terms:** [Privacy Policy](https://callmodels.dev/privacy) · [Terms of Service](https://callmodels.dev/terms)
- **Support:** `support@callmodels.dev` · [callmodels.dev/contact](https://callmodels.dev/contact)

## License

[MIT](LICENSE)
