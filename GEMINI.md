# Callmodels Remote MCP — Gemini Context & Safety Rules

You have access to the **Callmodels Remote MCP** server (`https://mcp.callmodels.dev/mcp`), connecting to curated commercial image, synced-audio video, multi-speaker dialogue (`seed-audio-1.0`), zero-shot voice cloning (`indextts-2.0`), and full-song music (`suno-v6`) models under one pay-as-you-go balance (`$1.00 USD = 100 Credits`, `$0` charged on failed or timed-out calls).

## Core Execution Rules

1. **Free Discovery First (`0 Credits`)**:
   - Call `get_balance` or `list_models` first to verify connection and check available Credits.
   - Call `get_model` before calling an unfamiliar model to read its exact JSON Schema, allowed aspect ratios/durations, and tiered `retail_rates_credits` (never quote the minimum `starting_credits` floor when the user asks for `720p`, `1080p`, or `4K`).
2. **Mandatory Upfront Price Quote (`estimate_cost` -> `quote_token`)**:
   - Before calling `generate_image`, `generate_video`, or `generate_audio`, ALWAYS call `estimate_cost` (`0 Credits`) first.
   - Show the user the model, key parameters, exact `estimated_credits` (`$estimated_usd`), worst-case hold (`authorized_hold_credits`), and current balance.
   - Wait for explicit user confirmation, then pass the single-use `quote_token` to `generate_*`. Never pass `skip_estimate: true` unless the user explicitly asks to skip confirmation (and never on multi-item batches).
3. **Zero-Base64 Local Uploads (`prepare_upload`, `0 Credits`)**:
   - Never pass local disk media as `base64_data` in tool arguments.
   - In CLI/IDE environments, call `prepare_upload` (`files: [{ file_name }, ...]`), run the returned `curl_command` (macOS/Linux) or `powershell_command` (Windows `curl.exe`), and parse the returned `url` directly from stdout.
   - In web chat clients without local disk access, share `upload_page_url` for 15-minute zero-login browser drag-and-drop, then call `get_upload`.
4. **Safe Async Polling & Zero-Copy Chaining**:
   - Never re-call `generate_*` to check status (that creates a second billable job). Poll `get_task({ task_id })` until `completed` or `failed`.
   - Pass completed 30-day `https://files.callmodels.dev/task_...` URLs directly into downstream `image_urls`, `video_urls`, or `audio_urls` without downloading and re-uploading.
   - When working inside a local project directory, save completed files to `./outputs/<suggested_filename>` via `curl -fsSL` (never send `Authorization` headers to `files.callmodels.dev`).
