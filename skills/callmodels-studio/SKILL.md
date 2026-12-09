---
name: callmodels-studio
description: Select the right commercial image, video, dialogue voiceover, voice cloning, or music model on Callmodels MCP, upload local references safely, confirm exact Credit quotes before spending, and chain 30-day outputs across modalities.
---

# Callmodels Studio — Model Selection & Safe Execution Guide

Use this skill whenever the user wants to generate or edit studio images, videos with sound, multi-speaker podcast/drama dialogue, cloned voiceovers, or full songs through the **Callmodels** MCP server (`https://mcp.callmodels.dev/mcp`, Registry ID: `dev.callmodels/mcp`).

## 1. Quick Model Picker (20 Curated Commercial Families)

Pick the model that matches the deliverable instead of guessing IDs. Call `get_model` (`0 Credits`) to verify exact schema enums before estimating.

### Image Generation, Transparent PNG & 8K Upscaling
- **`nano-banana-3` & `nano-banana-3-upscale`** (Google · `$0.0500` 1K / `$0.0650` 2K / `$0.1380` 4K / `$0.4000` 8K, refs/mask `$0.0020`/img; Upscale `$0.0600` 2K / `$0.1300` 4K / `$0.3900` 8K): Flagship 1K–8K studio generation with native `background: "transparent"` RGBA PNG cutouts (`+$0`), 15 aspect ratios (incl. `4:1`/`8:1`), up to 14 references + `mask_url`, plus dedicated batch 1–14 image upscaling (`nano-banana-3-upscale`, no prompt).
- **`nano-banana-pro`** (Google · `$0.0390` at 1K/2K, `$0.0580` at 4K): Best value default for 2K/4K studio product photography, sharp packaging/poster text, and 1–14 reference image fusion (`$0` extra ref fee).
- **`nano-banana-2.1`** (Google · `$0.0220` at 1K, `$0.0260` at 2K, `$0.0340` at 4K): Fast, economical everyday visuals, 1–14 zero-surcharge references, plus panoramic `4:1`, `8:1`, `1:4`, and `1:8` web ribbons.
- **`gpt-image-2.6-sunburst` / `gpt-image-2.6-flare`** (OpenAI · metered tokens, from `~$0.0139` at 16:9 1K low): Choose `sunburst` for intricate studio typography/materials up to 4K; choose `flare` for high-speed iteration, `mask_url` inpainting, `background: "transparent"`, and animated `gif` output (up to 16 references).
- **`seedream-5.5`** (BytePlus · `$0.0200` at 1K/1.5K, `$0.0350` at 2K): Deterministic flat-rate editorial photography and clean alpha-transparent PNG cutouts (`quality: "1.5K"` costs the same as `"1K"`).
- **`grok-imagine-image-2.0`** (xAI · `$0.0375` at 1K low): Expressive cinematic lighting, mobile `9:19.5`/`9:20` ratios, and single-call batch exploration (`n = 1..10`).

### Video Generation, Editing & Extension
- **Alibaba Happy Wan 1.0 (`happy-wan-1.0-*`)** (5 modes, **2–45s** or `duration: -1`, 480p–1080p, free synced audio, from `$0.0540/s` at 480p): Ultra-long single-shot 45s storytelling, up to 50 reference images + 10 videos + 10 audio clips, direct `video-edit` & `video-extend` with linear whole-second billing.
- **Alibaba Happy Wan 1.0 Prime (`happy-wan-1.0-prime-*`)** (5 modes, **2–45s** or `duration: -1`, 480p–1080p, free synced audio, from `$0.0810/s` output at 480p): Flagship cinema detail & physics with **40%-discounted input video billing (0.6× output rate)** on `reference-to-video`, `video-edit`, and `video-extend`.
- **`seedance-2.5-*`** (BytePlus · 6 modes, 4–30s or `duration: -1`, 480p–4K, free synced audio): Flagship multi-beat cinema narrative, first/last frame transitions (`image-to-video`), multimodal `reference-to-video`, `video-edit`, `video-extend`, and `draft-to-video`.
- **`magi-2-*`** (Sand AI · 3 modes, 4–30s, 1080p full-HD, free synced audio, flat `$0.100/s`): High-coherence 1080p cinema storytelling up to 30s with start/end frames (`image-to-video`) and up to 20 multimodal references (10 images + 5 videos + 5 audio clips in `reference-to-video`) at `$0` reference surcharge.
- **`seedance-2.5-flash-*`** (BytePlus · 5 modes, 4–30s, 480p/720p, free synced audio): Faster, lower-cost 720p HD storytelling (`$0.0830/s` at 480p).
- **`seedance-2.0-fast-*` / `seedance-2.0-*`** (BytePlus · 4–15s, free synced audio): Use `seedance-2.0-fast-*` (`$0.0498/s` at 480p) for everyday 480p/720p HD clips; switch to standard `seedance-2.0-*` when native `1080p` or lowercase `"4k"` mastering is required.
- **`grok-imagine-video-1.5-*`** (xAI · 1–15s, 480p–1080p, free synced audio, from `$0.0180/s` at 480p): High-value 1–15s clips (supports crisp 1–3s micro-loops, 2-frame transitions, and up to 14 reference images at `$0` extra ref fee).
- **`seedance-2.0-mini-*` & `seedance-1.0-pro-fast-*`**: Budget storyboard/testing tiers (`2.0-mini` includes synced audio from `$0.0226/s`; `1.0-pro-fast` renders 2–12s silent MP4s from `$0.0110/s`).

### Multi-Speaker Dialogue, Video Scoring, Dubbing, Stems & Music
- **`seed-audio-1.5` (4-Mode Suite · BytePlus · whole-second billing)**: Full production audio up to 6 minutes (360s) across 4 dedicated IDs: `seed-audio-1.5` (`$0.090/min`, up to 6 voices + SFX/BGM + free SRT/JSONL subtitles), `seed-audio-1.5-video-to-audio` (`$0.540/min`, score 4–360s video with dialogue/foley/BGM + muxed MP4), `seed-audio-1.5-video-dubbing` (`$0.360/min`, 30-language video localization with voice preservation + free muxed MP4 & subtitles), and `seed-audio-1.5-audio-separation` (`$0.030/min/track`, split 2–360s mix into up to 6 clean stems).
- **`seed-audio-1.0`** (BytePlus · `$0.0045/s` = `$0.270/min`, 5.0s min floor): Lightweight 1–3 speaker podcast & short-drama dialogue in a single file using `@audio1`, `@audio2`, `@audio3` tags. Mix 288 preset voices (`get_model` lists curated preset IDs) with WAV/MP3 voice-clone clips (`<= 30s`), or pass 1 scene photo in `image_urls` for mood narration.
- **`indextts-2.0`** (IndexTeam · `$0.0012/s` = `$0.072/min`, 5.0s min floor): Ultra-economical single-speaker zero-shot voice cloning from a `3–30s` uncompressed `.wav` sample with 9 decoupled emotion presets.
- **`suno-v6` / `suno-v6-mini` / `suno-v6-wild`** (Suno · `$0.0700/call` standard, `$0.1400/call` Max): Returns up to **2 full-length MP3/M4A songs** (plus cover art, duration, and lyrics) per call.

## 2. Non-Negotiable Safety & Cost Workflow

1. **Keyframes Before Expensive Video**: When a prompt involves product labels, characters, or complex composition, generate a 2K still image first, show it to the user for approval, and pass its `https://files.callmodels.dev/task_...` URL straight into video `image_urls` (zero-copy, no re-upload).
2. **Upload Local Files via `prepare_upload` (`0 Credits`)**:
   - Never base64-encode local files into tool JSON.
   - **CLI / IDE**: Call `prepare_upload({ files: [{ file_name }] })`, execute `curl_command` (POSIX) or `powershell_command` (Windows `curl.exe`), and read `url` directly from stdout.
   - **Web Chat**: Call `prepare_upload`, give the user `upload_page_url` to drag-and-drop in their browser, then call `get_upload`.
3. **Always Quote & Wait for Approval (`estimate_cost` -> `quote_token`)**:
   - Call `estimate_cost` (`0 Credits`), display `estimated_credits` (`$USD`), `authorized_hold_credits`, and `available_credits`, and wait for a clear "yes" before calling `generate_*` with `quote_token`.
4. **Poll Original Tasks & Deliver Cleanly**:
   - Poll `get_task({ task_id })` (`wait_seconds: 15`) until `completed` or `failed` (`$0` charged on failure; inspect `error_guidance` before retrying non-retryable errors).
   - Share inline image previews `![Generated image](url)` and 30-day download links (`download_url`), and save outputs locally to `./outputs/` when running inside a code workspace.
