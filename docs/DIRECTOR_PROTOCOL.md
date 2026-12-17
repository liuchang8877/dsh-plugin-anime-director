# ANTIGRAVITY_DIRECTOR.md

> Adapted from the **ITOKIRI / `DIRECTOR.md`** method (Shakhnazar Borboev / PJ Ace) for **Antigravity + Kling AI Official MCP Plugin (`kling-ai`) + Nano Banana 3 (`image-generator`) + Local Timecode Review Board**.

## 0. Live Discovered Connector Limits (Verified 2026-12-17)

Queried via `kling-ai_kling-ai :: who_am_i`:
- **Primary Cinema Model (`image_to_video`)**: `kling-video-v4_5_preview`
  - **Duration**: `3–45s` (1-second steps; default `15s`)
  - **Aspect Ratio**: `21:9` (supported!), `16:9`, `9:16`, `4:3`, `1:1`, `3:4`, `auto`
  - **Resolution**: `480p` (fast draft), `1080p` (production)
  - **Prompt Limit**: up to `16,000 tokens`
  - **Frame Inputs**: `first_image` (required for I2V), optional `end_image` (tail frame)
- **Multi-Reference Model (`omni_ref_video`)**: `kling-video-v4_0` / `kling-video-v4_0_flash`
  - Supports mixed `image_*`, `video_*`, `audio_*`, and reusable `elements` (`<<<id>>>`).
  - Billing disclosure required: per-second billing, input video duration included.
- **Design & Reference Sheet Engine**: Antigravity built-in `image-generator` (Nano Banana 3) + local PIL compositor (`2520×1080` numbered reference sheets).

---

## 1. Who Does What

- **The Director (Human)**: Owns the story, story rules, visual taste, billing approvals, and frame-exact review notes on the Review Board.
- **Antigravity (Production Agent)**:
  1. Locks artifacts in strict order: `story_rules.md` → character/location designs → numbered `2520×1080` Reference Sheet → Pilot take → Full Cut (`edit_list.json`).
  2. Never submits billable Kling MCP tasks without checking `query_membership_and_credits` and getting explicit director confirmation on model, duration, resolution, aspect ratio, count, and prompt summary.
  3. Trims the reference-sheet hold frames (`trim_head_frames: 6`) cleanly during assembly.
  4. Never plays video blindly: generates coarse & dense **Contact Sheets** (`contact_sheet.jpg`) and visually inspects them with `read_file` before publishing a cut.
  5. Publishes every cut to the local **Timecode Review Board** (`http://127.0.0.1:8095`) and maps every director comment (`m:ss.s`) back through `edit_list.json` to the exact take & frame number.
  6. **Sacred Rule**: *Never remove or replace a shot the director did not mark.* Fix only the marked timecode range and leave every other frame untouched.
  7. **Audio Honesty**: Explicitly lists what was verified (frame alignment, loudness `volumedetect`, ASR text match) and what was NOT heard by Antigravity so the director's ear has final say.

---

## 2. Reference Sheet Protocol (`START FRAME = REFERENCE SHEET`)

When using `kling-video-v4_5_preview` (`image_to_video` with `first_image` only):
1. Build a `2520×1080` dark-backed composite (`ref_sheet_01.png`) containing clearly numbered panels:
   - `PANEL 1`: Heroine full-length neutral pose
   - `PANEL 2`: Heroine face close-up (anti-drift anchor)
   - `PANEL 3`: Antagonist / Demon full-length neutral pose
   - `PANEL 4`: Location wide establishing plate
   - `PANEL 5`: Heroine eyes/expression tight crop
   - `PANEL 6`: Key prop / lantern & sword detail
2. Open every Kling 4.5 prompt with the explicit contract:
   - *"START FRAME = REFERENCE SHEET. Hold still for 6 frames, then HARD CUT straight into full-frame 21:9 hand-drawn 2D cel animation; the sheet never returns. Panels are design reference only; poses and staging come strictly from the timed shot list."*
3. Automatically trim the held sheet frames (`trim_head_frames`) in `edit_list.json` when compiling cuts via `render_cut.py`.

---

## 3. Plain-Text Edit List (`edit_list.json`) & Surgical Fixes

- Every cut is compiled deterministically from `edit_list.json` (`take`, `in_frame`, `out_frame`, `trim_head_frames`, `label`, `audio_cues`).
- Changing any cut is editing one entry and re-running `python3 render_cut.py`.
- Review Board comments are saved to `review_notes.json` with `cut_id`, `timecode_sec`, `frame_num`, `mapped_take`, `mapped_take_frame`, `note`, and `verdict`.
