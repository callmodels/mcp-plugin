---
trigger: model_decision
description: Guidance for generating 1K–8K & transparent PNG UI assets (Nano Banana 3), batch upscaling, synced-audio video, dubbing, voiceovers, or Suno music via Callmodels MCP.
---

# Callmodels Remote MCP — Safe Execution & Frontend Asset Rules

When calling tools on the **Callmodels Remote MCP** server (`https://mcp.callmodels.dev/mcp`, 55 public model IDs across 20 commercial families):

1. **Free Schema & Balance Discovery (`0 Credits`)**:
   - Call `get_balance` or `list_models` to verify OAuth connection and inspect available Credits + sub-key daily/per-task caps.
   - Call `get_model` before calling an unfamiliar model to read exact allowed enums, aspect ratios, durations, and tiered `retail_rates_credits`.
2. **Mandatory Price Quote & Spend Lock (`estimate_cost` -> `quote_token`)**:
   - Always call `estimate_cost` (`0 Credits`) first, present `estimated_credits` (`$USD` at `$1 = 100 Credits`) and `available_credits` to the user, and wait for explicit approval before passing the single-use `quote_token` to `generate_image`, `generate_video`, or `generate_audio`.
3. **Nano Banana 3 Transparent UI Assets & `<svg>` Guardrails**:
   - **1 isolated subject per call**: `nano-banana-3` enforces `1` output per call. Never prompt it to split a UI into multiple separate layer files in a single call; pass `background: "transparent"` (`+0 Credits`) for one centered subject per call (or batch multiple separate single-subject items via `estimate_cost({ inputs: [...] })`).
   - **Save directly to `./public/`**: Poll `get_task` (`wait_seconds: 15`) until `completed`, then save the 30-day `files.callmodels.dev` URL locally via `local_save_commands` (`curl -fsSL`, never sending `Authorization` headers to `files.callmodels.dev`).
   - **Clean semantic `<svg>` first**: Author hand-crafted `<svg viewBox="...">` / React TSX components for flat geometric UI icons and logos; use `npx -y @neplex/vectorizer` only when curve-tracing complex multi-color raster illustrations.
4. **Zero-Base64 Reference Uploads (`prepare_upload`, `0 Credits`)**:
   - Never pass local disk media as `base64_data` in tool arguments. Call `prepare_upload` and execute the returned `curl_command` / `powershell_command` (or share `upload_page_url` in browser chat).
