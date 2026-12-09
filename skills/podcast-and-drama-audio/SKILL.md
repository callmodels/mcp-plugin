---
name: podcast-and-drama-audio
description: Produce cohesive multi-speaker AI podcasts, explainer conversations, and short-drama dialogues using Callmodels Seed Audio 1.5 (up to 6 min / 6 speakers + SRT subtitles) or Seed Audio 1.0, optional Suno V6 intro music, and Nano Banana Pro cover art.
---

# Two-Speaker Podcast & Multi-Role Drama Audio Workflow

Use this skill when the user wants to turn an article, topic, product brief, or story script into a natural **2–6 speaker podcast**, **explainer dialogue**, or **multi-character short drama**—optionally bundled with synced SRT/JSONL subtitles, custom intro/BGM music, and episode cover art.

## Why This Workflow Works Without Audio Editing Software

Choose **`seed-audio-1.5`** (`$0.090/min`, whole-second billing, up to **6 minutes / 360s** and **6 voices** via `audio_urls`, with optional `subtitles: true` SRT/JSONL export and built-in scene SFX/BGM) for longer or scored episodes, or **`seed-audio-1.0`** (`$0.270/min`, up to 120s / 3 voices via `audio_references`) for quick lightweight conversations.

## Step-by-Step Director Playbook

### Step 1: Cast Voices (`0 Credits`)
1. Call `get_model({ model: "seed-audio-1.0" })` to inspect the curated `preset_voices` catalog (warm podcast hosts, crisp news anchors, expressive drama leads across English and Chinese).
2. If the user provides their own `.wav` or `.mp3` voice recording (`<= 30s`, `<= 10 MB`), upload it at `0 Credits` via `prepare_upload` (in CLI/IDE run `curl_command`; in web chat share `upload_page_url` + `get_upload`). You can freely mix preset voice IDs and uploaded voice-clone URLs across slots 1–3 in `audio_references`!
   - *Constraint check*: `audio_references` (1–3 items) and `image_urls` (1 mood image) are mutually exclusive—never pass both in one request.

### Step 2: Draft a Natural Conversational Script
Write crisp, spoken-style lines (1–1,500 characters per call) prefixed with `@audio1`, `@audio2`, or `@audio3` (or `@音频1`..`@音频3`) matching the exact slot order in `audio_references`:
- Keep turns punchy (1–3 sentences per turn) with natural reactions, brief interjections, and clear topic handoffs rather than stiff essay paragraphs.
- If the user asks for a long 4–6 minute episode (`> 1,500` chars), split the script into logical 60–90 second acts using the **exact same `audio_references` array** so vocal timbres stay locked across parts, and estimate all parts upfront.

### Step 3: Optional Companion Assets (Ask Before Adding)
Ask whether the user wants:
- **Podcast / Drama Cover Art (`nano-banana-pro`, `1:1` 2K = `3.9 Credits` / `$0.0390`)**: Clean square show artwork with legible episode title typography.
- **Instrumental Intro / Lo-Fi BGM (`suno-v6`, `instrumental: true` = `7 Credits` / `$0.0700`)**: Up to 2 full-length instrumental tracks per call.

### Step 4: Quote Total Cost & Generate After Approval
1. Run `estimate_cost` (`0 Credits`) for `seed-audio-1.0` (and any requested cover/music task).
2. Present a clear itemized breakdown (`$0.0045/s` = `$0.270/min` on `seed-audio-1.0`, `5.0s` minimum floor = `$0.0225`; `$0` on failed runs) and wait for explicit user approval.
3. Submit `generate_audio` (and optional `generate_image`) with each returned `quote_token`, poll `get_task` until `completed`, and deliver:
   - The 30-day stream/download link (`results[0].url` & `download_url`),
   - The final script with speaker attributions,
   - Local saved files under `./outputs/` when running in a local workspace.
