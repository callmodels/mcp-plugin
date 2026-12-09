---
name: product-visual-and-video
description: Turn a product photo or brand brief into 2K/4K studio hero imagery and a synced-audio commercial video clip using Callmodels Nano Banana Pro and Seedance 2.5 or Grok Imagine Video 1.5.
---

# Product Packshot to 4K Visual & Synced-Audio Video Workflow

Use this skill when the user wants e-commerce hero photos, launch banners, ad creatives, or product reveal videos—especially when preserving exact product packaging, labels, or brand aesthetics matters.

## Core Golden Rule: Approve a Cheap Still Frame Before Rendering Video

Rendering a 2K studio image costs a few cents, whereas rendering high-resolution video costs significantly more. **Never jump straight to video when composition or packaging text is not locked yet**—nail the hero still first, then zero-copy animate it!

## Step-by-Step Pipeline

### Step 1: Ingest Product / Style References (`0 Credits`)
If the user has 1–14 product packshots, logo plates, or lighting references:
1. Check aspect ratio/dimensions guidelines (`JPG/PNG/WebP`, avoid extreme `> 6:1` tall screenshots—crop locally first if needed).
2. Call `prepare_upload` (`0 Credits`): run `curl_command` / `powershell_command` in CLI/IDE, or share `upload_page_url` in web chat and call `get_upload` to get verified 24h `https://files.callmodels.dev/uploads/...` URLs.

### Step 2: Lock the Hero Keyframe (`nano-banana-3`, `nano-banana-pro`, or `gpt-image-2.6-sunburst`)
1. Choose **`nano-banana-3`** when you need native transparent-background RGBA PNG cutouts (`background: "transparent"`, `+$0`), native `8K` print masters, or batch `2K`/`4K`/`8K` upscaling (`nano-banana-3-upscale`). Default to **`nano-banana-pro`** (`2K` flat `3.9 Credits` / `$0.0390`, `4K` flat `5.8 Credits` / `$0.0580`, 1–14 reference images included at `$0` extra fee) for lower-cost commercial posters and sharp product labels; use **`nano-banana-2.1`** for budget panoramic `4:1` / `8:1` web banners.
2. Call `get_model` -> `estimate_cost` (`0 Credits`), show the exact quote to the user, and wait for approval.
3. Call `generate_image` with `quote_token`, display the completed preview inline (`![Hero preview](url)`), and confirm the user is happy with the product geometry and text before moving to video.

### Step 3: Zero-Copy Animate into Synced-Audio Video
Once the hero frame is approved, pass its `https://files.callmodels.dev/task_...` URL **directly** into `image_urls` (never download and re-upload):
- **Fast, high-value 5–10s commercial spot with sound**: Choose **`grok-imagine-video-1.5-image-to-video`** (`720p` = `$0.0350/s`, `1080p` = `$0.0620/s` for single-frame I2V; native audio included automatically—do NOT pass `generate_audio`).
- **Long-take 2–45s story ad, video edit, or clip extension**: Choose **`happy-wan-1.0-image-to-video`** (`$0.054–$0.216/s`) or flagship **`happy-wan-1.0-prime-image-to-video`** (`$0.081–$0.324/s`, input videos billed at 0.6× on R2V/Edit/Extend).
- **1080p long-take commercial with synced dialogue or multimodal video/audio refs**: Choose **`magi-2-image-to-video`** or **`magi-2-reference-to-video`** (`4–30s`, flat `$0.100/s` with `$0` surcharge on up to 10 images + 5 videos + 5 audio clips).
- **Cinematic 5–30s multi-beat camera movement, start+end frame transition, or 4K master**: Choose **`seedance-2.5-image-to-video`** (or `seedance-2.0-fast-image-to-video` for budget 720p HD), keeping `aspect_ratio: "adaptive"` and `generate_audio: true` (`$0` audio surcharge).

### Step 4: Quote, Render & Deliver
1. Call `estimate_cost` (`0 Credits`) for the chosen video model, resolution, and duration, and get explicit user confirmation.
2. Submit `generate_video` with `quote_token` and poll `get_task({ task_id, wait_seconds: 20 })` until `completed`.
3. Deliver both the 30-day signed still image and MP4 video download links (and save into `./outputs/` if working in a local project folder).
