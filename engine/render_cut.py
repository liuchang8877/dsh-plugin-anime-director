#!/usr/bin/env python3
"""
Deterministic Plain-Text Edit List Compiler & Contact Sheet Generator
Follows ANTIGRAVITY_DIRECTOR.md (§3 Reference Sheet trim, §6 Contact Sheet QA, §7 Plain-Text Edit List).
"""
from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
CUTS_DIR = BASE_DIR / "cuts"
CUTS_DIR.mkdir(parents=True, exist_ok=True)
EDIT_LIST_PATH = BASE_DIR / "edit_list.json"


def run(cmd: list[str]) -> None:
    res = subprocess.run(cmd, capture_output=True, text=True)
    if res.returncode != 0:
        raise RuntimeError(f"Command failed ({res.returncode}): {' '.join(cmd)}\n{res.stderr[-800:]}")


def compile_cut(cut_id: str) -> dict:
    data = json.loads(EDIT_LIST_PATH.read_text(encoding="utf-8"))
    cut = next((c for c in data["cuts"] if c["cut_id"] == cut_id), None)
    if not cut:
        raise ValueError(f"Cut not found in edit_list.json: {cut_id}")

    fps = int(cut.get("fps", 30))
    w, h = int(cut.get("width", 1680)), int(cut.get("height", 720))
    tmp_dir = CUTS_DIR / f"_tmp_{cut_id}"
    tmp_dir.mkdir(parents=True, exist_ok=True)

    seg_files: list[Path] = []
    timeline_map = []
    cursor_sec = 0.0
    cursor_frame = 0

    for idx, tk in enumerate(cut["takes"]):
        src = BASE_DIR / tk["source"]
        if not src.exists():
            raise FileNotFoundError(f"Missing take media: {src}")
        trim_head = int(tk.get("trim_head_frames", 0))
        in_f = int(tk.get("in_frame", 0)) + trim_head
        out_f = int(tk.get("out_frame", 0))
        seg_out = tmp_dir / f"seg_{idx:02d}_{tk['take_id']}.mp4"

        vf = f"fps={fps},scale={w}:{h}:force_original_aspect_ratio=decrease,pad={w}:{h}:(ow-iw)/2:(oh-ih)/2:color=black"
        if out_f > in_f:
            start_s = in_f / fps
            dur_s = (out_f - in_f) / fps
            cmd = [
                "ffmpeg", "-y", "-v", "error",
                "-ss", f"{start_s:.4f}", "-t", f"{dur_s:.4f}",
                "-i", str(src),
                "-vf", vf,
                "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "18",
                "-c:a", "aac", "-ar", "48000", "-ac", "2",
                str(seg_out),
            ]
        else:
            cmd = [
                "ffmpeg", "-y", "-v", "error",
                "-i", str(src),
                "-vf", vf,
                "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "18",
                "-c:a", "aac", "-ar", "48000", "-ac", "2",
                str(seg_out),
            ]
        run(cmd)
        seg_files.append(seg_out)

        dur_raw = subprocess.check_output([
            "ffprobe", "-v", "error", "-show_entries", "format=duration",
            "-of", "default=nw=1:nk=1", str(seg_out)
        ], text=True).strip()
        seg_dur = float(dur_raw or 0.0)
        seg_frames = max(1, round(seg_dur * fps))
        timeline_map.append({
            "take_id": tk["take_id"],
            "label": tk.get("label", tk["take_id"]),
            "source": tk["source"],
            "trim_head_frames": trim_head,
            "cut_start_sec": round(cursor_sec, 3),
            "cut_end_sec": round(cursor_sec + seg_dur, 3),
            "cut_start_frame": cursor_frame,
            "cut_end_frame": cursor_frame + seg_frames,
            "source_in_frame": in_f,
        })
        cursor_sec += seg_dur
        cursor_frame += seg_frames

    concat_txt = tmp_dir / "concat.txt"
    concat_txt.write_text("\n".join(f"file '{p.resolve()}'" for p in seg_files) + "\n", encoding="utf-8")

    out_mp4 = CUTS_DIR / f"{cut_id}.mp4"
    run([
        "ffmpeg", "-y", "-v", "error",
        "-f", "concat", "-safe", "0", "-i", str(concat_txt),
        "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "18",
        "-c:a", "aac", "-ar", "48000", "-b:a", "192k",
        "-movflags", "+faststart",
        str(out_mp4),
    ])

    # Generate coarse 4x3 Contact Sheet for Antigravity visual QA (§6)
    cs_path = CUTS_DIR / f"{cut_id}_contact_sheet.jpg"
    sample_fps = max(0.35, 12.0 / max(1.0, cursor_sec))
    run([
        "ffmpeg", "-y", "-v", "error",
        "-i", str(out_mp4),
        "-vf", f"fps={sample_fps:.4f},scale=420:180,tile=4x3:padding=8:margin=8:color=#0B0D14",
        "-frames:v", "1", "-q:v", "3",
        str(cs_path),
    ])

    # Check audio loudness (§9 Audio Honesty)
    vol = subprocess.run(
        ["ffmpeg", "-i", str(out_mp4), "-af", "volumedetect", "-f", "null", "-"],
        capture_output=True, text=True
    ).stderr
    max_vol = ""
    mean_vol = ""
    for line in vol.splitlines():
        if "max_volume:" in line:
            max_vol = line.split("max_volume:")[1].strip()
        if "mean_volume:" in line:
            mean_vol = line.split("mean_volume:")[1].strip()

    meta = {
        "cut_id": cut_id,
        "title": cut.get("title", cut_id),
        "video_file": f"cuts/{cut_id}.mp4",
        "contact_sheet": f"cuts/{cut_id}_contact_sheet.jpg",
        "fps": fps,
        "width": w,
        "height": h,
        "duration_sec": round(cursor_sec, 3),
        "total_frames": cursor_frame,
        "max_volume": max_vol,
        "mean_volume": mean_vol,
        "timeline_map": timeline_map,
        "changes_note": cut.get("changes_note", ""),
        "checked_by_agent": cut.get("checked_by_agent", []),
        "not_checked_by_agent": cut.get("not_checked_by_agent", []),
    }
    (CUTS_DIR / f"{cut_id}_meta.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(meta, ensure_ascii=False, indent=2))
    return meta


if __name__ == "__main__":
    cid = sys.argv[1] if len(sys.argv) > 1 else "cut_01"
    compile_cut(cid)
