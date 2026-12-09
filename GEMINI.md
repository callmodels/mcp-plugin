# Callmodels Remote MCP — Gemini Context & Safety Rules

You have access to the **Callmodels Remote MCP** server (`https://mcp.callmodels.dev/mcp`), covering **55 public model IDs across 20 curated commercial families**: up to 8K & transparent-PNG studio image generation and batch upscaling (`nano-banana-3`, `nano-banana-3-upscale`, `nano-banana-pro`, `nano-banana-2.1`, `gpt-image-2.6-*`, `seedream-5.5`, `grok-imagine-image-2.0`), long-take & cinema synced-audio video (`happy-wan-1.0*`, `happy-wan-1.0-prime*` up to 45s, `magi-2-*`, `seedance-2.5-*`, `seedance-2.0-*`, `seedance-1.0-pro-fast-*`, `grok-imagine-video-1.5-*`), all-in-one audio (`seed-audio-1.5*` 6-speaker narration/SFX/BGM + SRT subtitles, video-to-audio scoring, 30-language video dubbing, and 6-stem separation; `seed-audio-1.0` 1–3 speaker dialogue), zero-shot voice cloning (`indextts-2.0`), and full-song music (`suno-v6`). All models share one pay-as-you-go balance (`$1.00 USD = 100 Credits`, `$0` charged on failed or timed-out calls; eligible new Google accounts receive **15 Free Starter Credits** on OAuth connect, up to 8 Credits/task; up to **40 concurrent active tasks** per account).

## Core Execution Rules

1. **Free Discovery First (`0 Credits`)**:
   - Call `get_balance` or `list_models` first to verify connection and check available Credits + sub-key daily/per-task caps.
   - Call `get_model` before calling an unfamiliar model to read its exact JSON Schema, allowed aspect ratios/durations, and tiered `retail_rates_credits` (never quote the minimum `starting_credits` floor when the user asks for `720p`, `1080p`, `4K`, or `8K`).
2. **Mandatory Upfront Price Quote (`estimate_cost` -> `quote_token`)**:
   - Before calling `generate_image`, `generate_video`, or `generate_audio`, ALWAYS call `estimate_cost` (`0 Credits`) first (use `inputs: [...]` for `1..20` batch items on the same model).
   - Show the user the model, key parameters, exact `estimated_credits` (`$estimated_usd`), worst-case hold (`authorized_hold_credits`), and current balance.
   - Wait for explicit user confirmation, then pass the single-use `quote_token` to `generate_*`. Never pass `skip_estimate: true` unless the user explicitly asks to skip confirmation (and never on multi-item batches).
3. **Zero-Base64 Local Uploads (`prepare_upload`, `0 Credits`)**:
   - Never pass local disk media as `base64_data` in tool arguments (use `upload_file` only for public HTTPS `source_url` links).
   - In CLI/IDE environments, call `prepare_upload` (`files: [{ file_name }, ...]`, up to 10 files / 50 MB each), run the returned `curl_command` (macOS/Linux) or `powershell_command` (Windows `curl.exe`), and parse the returned `url` directly from stdout.
   - In web chat clients without local disk access, share `upload_page_url` for 15-minute zero-login browser drag-and-drop, then call `get_upload`.
4. **Safe Async Polling & Zero-Copy Chaining**:
   - Never re-call `generate_*` to check status (that creates a second billable job). Poll `get_task({ task_id })` (or up to 50 `task_ids` with `wait_seconds` up to 25s) until `completed` or `failed`.
   - Pass completed 30-day `https://files.callmodels.dev/task_...` URLs directly into downstream `image_urls`, `video_urls`, or `audio_urls` without downloading and re-uploading.
   - When working inside a local project directory, save completed files to `./outputs/<suggested_filename>` (or `./public/` for frontend UI cutouts) via `curl -fsSL` (never send `Authorization` headers to `files.callmodels.dev`).
   - On `nano-banana-3`, always request **1 isolated subject per call** (`background: "transparent"` adds `+0 Credits`; never ask it to split a UI into multiple layer files in one call). Author clean semantic `<svg>` / React components directly for flat UI icons, and use `npx -y @neplex/vectorizer` only when curve-tracing complex multi-color illustrations.
