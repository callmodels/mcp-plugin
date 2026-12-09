---
name: nano-banana-ui-assets
description: Generate isolated transparent-background RGBA PNG UI icons, product cutouts, mascots, 4:1/8:1 hero banners, and clean semantic SVG/React assets using Callmodels Nano Banana 3 and Nano Banana 3 Upscale.
---

# Nano Banana 3 Transparent UI Assets, Logos & Frontend Media Workflow

Use this skill whenever the user wants **transparent-background UI illustrations**, **app icons**, **product cutouts**, **empty-state mascots**, **panoramic `4:1` / `8:1` web headers**, **8K print masters**, or **clean `<svg>` / React visual components** inside Claude, Claude Code, Google Antigravity, Cursor, or Codex via **Callmodels MCP** (`https://mcp.callmodels.dev/mcp`).

## 1. Two Non-Negotiable Production Guardrails

1. **Strictly 1 Isolated Asset per `nano-banana-3` Call (`maxOutputCount: 1`)**:
   - **NEVER** prompt `nano-banana-3` to "split this UI into multiple separate layer files" or "return 4 separate images in one call". `nano-banana-3` delivers **1 isolated asset per task**.
   - Always describe **one centered, self-contained subject** with clean breathing room around all four edges, exact brand `#HEX` palette colors, and `background: "transparent"` (`+0 Credits` across 1K, 2K, 4K, and 8K).
   - When a frontend screen needs multiple distinct transparent assets (for example, 3 feature illustrations), pass an `inputs: [...]` array (`1..20` single-subject items) into one `estimate_cost` call so the user approves the exact combined quote upfront.
2. **Honest Transparent PNG + Clean Semantic `<svg>` Workflow**:
   - **Raster 3D / glass / textured cutouts & hero art**: Generate a true RGBA alpha-channel PNG with `nano-banana-3` (`background: "transparent"`, `resolution: "1K"` for UI icons/thumbnails at `$0.0500` or `"2K"` for Retina hero plates at `$0.0650`) and save straight into `./public/` using `get_task`'s `local_save_commands`.
   - **Flat geometric UI icons, nav glyphs & wordmark logos**: Do NOT run broken bitmap tracers on simple geometry (`vtracer` and `potrace` on npm do not expose CLI `bin` executables and fail under `npx`). Instead, author clean, hand-tuned semantic `<svg viewBox="...">` / React TSX components directly in code (optionally referencing a `1K` Nano Banana 3 visual draft for composition).
   - **Complex multi-color illustration vectorization (only when curve tracing is explicitly required)**: Save the `2K` transparent PNG locally first, then run `npx -y @neplex/vectorizer` to convert complex multi-color artwork into vector paths.

## 2. Tier & Model Selection Cheat Sheet (`$1.00 = 100 Credits`)

- **`nano-banana-3` (Transparent RGBA PNG `+$0`, 15 ratios incl. `1:1`, `16:9`, `4:1`, `8:1`)**: `1K` = `5 Credits` (`$0.0500`), default `2K` = `6.5 Credits` (`$0.0650`), `4K` = `13.8 Credits` (`$0.1380`), native `8K` = `40 Credits` (`$0.4000`); optional reference images + `mask_url` inpainting add `$0.0020/img` (up to 14 combined).
- **`nano-banana-3-upscale` (Prompt-free batch upscaling for 1–14 existing images)**: `2K` = `$0.0600/img`, `4K` = `$0.1300/img`, `8K` = `$0.3900/img` (source image included; `8K` target requires `>= 2K` source; no `prompt` or `size` allowed).
- **`nano-banana-pro` (Opaque studio photography & sharp packaging text)**: When transparent alpha cutout is NOT needed, switch on the same wallet to `nano-banana-pro` at `$0.0390` (`2K`, 1–14 references included at `$0` surcharge).

## 3. Step-by-Step Execution Playbook

### Step 1: Craft a Clean Single-Subject Cutout Prompt
- State the exact material, lighting direction, camera angle, and brand `#HEX` accents (e.g., *"Isometric frosted-emerald glass shield icon with brushed `#C9F06B` rim highlight, crisp silhouette centered with 12% margin, isolated on a transparent background, zero drop shadow clipping"*).
- If matching an existing UI screenshot or brand style guide on disk, call `prepare_upload` (`0 Credits`) first—never base64-encode local images into tool JSON.

### Step 2: Quote & Lock Price Before Spending (`0 Credits`)
1. Call `get_model({ model: "nano-banana-3" })` if you need to verify allowed `size` ratios or `mask_url` rules.
2. Call `estimate_cost` (`0 Credits`) with `model: "nano-banana-3"`, `resolution: "1K"` or `"2K"`, `size`, and `background: "transparent"`.
3. Show the user `estimated_credits` (`$USD`) and `available_credits` (eligible new OAuth accounts have `15 Free Starter Credits` = 3 free `1K` or 2 free `2K` transparent PNGs; failed runs cost `$0`), and wait for explicit approval.

### Step 3: Render, Save Directly to `./public/` & Wire Component Code
1. Call `generate_image` with the approved `quote_token`, then poll `get_task({ task_id, wait_seconds: 15 })` until `completed`.
2. **In Claude Web / Desktop**: Render the inline preview `![Transparent UI asset](url)` and share the 30-day `download_url`.
3. **In Claude Code / Antigravity / Cursor**: Save the delivered RGBA PNG directly into the project's static assets folder (such as `./public/images/<asset-name>.png`) using `curl -fsSL "<results[0].url>" -o "./public/images/<asset-name>.png"` (matching `local_save_commands`, **never** passing an `Authorization` header to `files.callmodels.dev`), set explicit `width`, `height`, and descriptive `alt` attributes in JSX/HTML, and verify transparency over both light and dark surfaces.
