#!/usr/bin/env python3
"""
InkBlade Studio — Productized AI Anime Directing Workbench powered by dsh-plugin-anime-director
Serves:
  - Productized 21:9 Cinema Review & Directing UI (studio/static/index.html)
  - Real-time SSE streaming bridge to isolated dsh 0.3 + dsh-plugin-anime-director (7 native Cordis tools)
  - 1-click offline baking of cpp-3d-styles Look presets (finish35 / ukiyo305 / ink81 / ember48) into new Cuts
  - Range-enabled MP4 video streaming, timecode note CRUD, verdicts, and Physics3 QA telemetry
"""
from __future__ import annotations

import json
import mimetypes
import os
import queue
import re
import subprocess
import threading
import time
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

PLUGIN_ROOT = Path(__file__).resolve().parent.parent
STATIC_DIR = Path(__file__).resolve().parent / "static"
PROJECT_DIR = Path(
    os.environ.get(
        "DIRECTOR_PROJECT_DIR",
        str(PLUGIN_ROOT.parent / "antigravity-anime-director"),
    )
).resolve()
CUTS_DIR = PROJECT_DIR / "cuts"
NOTES_PATH = PROJECT_DIR / "review_notes.json"
LOOK_PATH = PROJECT_DIR / "look_preset.json"
VFX_PATH = PROJECT_DIR / "vfx_cues.json"
EDIT_LIST_PATH = PROJECT_DIR / "edit_list.json"
DSH_RUNNER = PLUGIN_ROOT / ".dsh-runtime" / "run-dsh.sh"
VFX_BAKER = PLUGIN_ROOT / "engine" / "bake_afterstrike_vfx.mjs"
SATSUEI_BAKER = PLUGIN_ROOT / "engine" / "bake_satsuei_light.py"

mimetypes.add_type("application/javascript", ".mjs")
mimetypes.add_type("audio/wav", ".wav")

HOST = os.environ.get("STUDIO_HOST", "127.0.0.1")
PORT = int(os.environ.get("STUDIO_PORT", "8095"))

# Active SSE subscribers and live dsh session state
_SSE_LOCK = threading.Lock()
_SSE_CLIENTS: list[queue.Queue] = []
_DSH_BUSY = threading.Lock()
_DSH_HISTORY: list[dict] = []


def broadcast_event(event_type: str, payload: dict) -> None:
    msg = {"type": event_type, "ts": time.strftime("%H:%M:%S"), **payload}
    with _SSE_LOCK:
        dead = []
        for q in _SSE_CLIENTS:
            try:
                q.put_nowait(msg)
            except queue.Full:
                dead.append(q)
        for q in dead:
            _SSE_CLIENTS.remove(q)


def read_json(path: Path, default):
    try:
        if path.exists():
            return json.loads(path.read_text(encoding="utf-8"))
    except Exception:
        pass
    return default


def write_json(path: Path, data) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")


def list_cuts() -> list[dict]:
    cuts = []
    if CUTS_DIR.exists():
        for p in sorted(CUTS_DIR.glob("*_meta.json")):
            obj = read_json(p, None)
            if obj:
                cuts.append(obj)
    return cuts


def map_timecode_to_take(cut_meta: dict, t_sec: float) -> dict:
    fps = int(cut_meta.get("fps", 30))
    frame_num = max(0, round(t_sec * fps))
    for seg in cut_meta.get("timeline_map", []):
        if seg["cut_start_sec"] <= t_sec <= seg["cut_end_sec"] + 0.05:
            local_f = max(0, frame_num - seg["cut_start_frame"])
            return {
                "take_id": seg["take_id"],
                "label": seg["label"],
                "source": seg["source"],
                "take_frame": seg["source_in_frame"] + local_f,
                "cut_frame": frame_num,
            }
    return {"take_id": "unknown", "label": "时间轴外", "source": "", "take_frame": 0, "cut_frame": frame_num}


def bake_look_into_new_cut(params: dict) -> dict:
    """Apply selected cpp-3d-styles Look preset + sliders offline via FFmpeg filtergraph into a brand-new Cut."""
    cuts = list_cuts()
    if not cuts:
        return {"ok": False, "error": "当前项目暂无可烘焙的基准版本"}
    src_cut_id = str(params.get("source_cut_id") or cuts[-1]["cut_id"])
    src_meta = next((c for c in cuts if c["cut_id"] == src_cut_id), cuts[-1])
    src_mp4 = PROJECT_DIR / src_meta["video_file"]
    if not src_mp4.exists():
        return {"ok": False, "error": f"找不到基准成片：{src_meta['video_file']}"}

    # Compute next cut_id (cut_04, cut_05, ...)
    nums = []
    for c in cuts:
        m = re.search(r"(\d+)$", c["cut_id"])
        if m:
            nums.append(int(m.group(1)))
    next_num = (max(nums) + 1) if nums else 4
    new_cut_id = f"cut_{next_num:02d}"

    preset = str(params.get("preset") or "finish35")
    hal = float(params.get("halation", 65)) / 100.0
    grn = float(params.get("grain", 28)) / 100.0
    shd = float(params.get("shadow", 25)) / 100.0
    vig = float(params.get("vignette", 38)) / 100.0

    preset_names = {
        "finish35": "35mm 胶片光晕 (finish.h)",
        "ukiyo305": "浮世绘宣纸 (#305)",
        "ink81": "飞白水墨留红 (#81)",
        "ember48": "余烬夜色高反差 (#48)",
        "raw": "纯净赛璐珞",
    }
    title = str(params.get("title") or f"Cut {next_num:02d} — {preset_names.get(preset, preset)} 烘焙版")

    # Build faithful FFmpeg optical & stylistic filter chain
    vf_chain = []
    if preset == "ukiyo305":
        vf_chain.append("eq=contrast=1.16:saturation=1.22:gamma=0.96,colorbalance=rs=0.05:gs=0.01:bs=-0.04:rh=0.06:bh=-0.05")
    elif preset == "ink81":
        # High-contrast sumi ink with warm vermilion bias
        vf_chain.append("eq=contrast=1.36:saturation=0.38:brightness=-0.02,colorbalance=rs=0.08:bs=-0.04:rm=0.06")
    elif preset == "ember48":
        vf_chain.append("eq=contrast=1.28:saturation=1.24:gamma=0.92,colorbalance=rs=0.08:gs=-0.01:bs=0.04:rh=0.10")
    else:
        # finish35 filmic curve + warm highlight rolloff
        vf_chain.append("eq=contrast=1.10:saturation=1.08:gamma=0.97,colorbalance=rh=0.06:gh=0.02:bh=-0.02")

    if shd > 0.05:
        vf_chain.append(f"eq=contrast={1.0 + shd * 0.22:.3f}:brightness={-shd * 0.035:.3f}")
    if grn > 0.05:
        vf_chain.append(f"noise=alls={max(2, int(grn * 14))}:allf=t+u")
    if vig > 0.05:
        vf_chain.append(f"vignette=angle={0.28 + vig * 0.45:.3f}")

    # Optional bright-pass warm halation bloom via split+gblur+screen blend
    out_take_rel = f"takes/take_{new_cut_id}_baked.mp4"
    out_take = PROJECT_DIR / out_take_rel
    base_vf = ",".join(vf_chain) if vf_chain else "null"
    if hal > 0.08:
        fc = (
            f"[0:v]{base_vf},split=2[main][hi];"
            f"[hi]lutyuv=y='if(gt(val,175),val-175,0)',gblur=sigma={8 + hal * 16:.1f},"
            f"colorbalance=rh=0.35:gh=0.08:bh=-0.15[glow];"
            f"[main][glow]blend=all_mode=screen:all_opacity={min(0.65, hal * 0.55):.2f}[vout]"
        )
        cmd = [
            "ffmpeg", "-y", "-v", "error", "-i", str(src_mp4),
            "-filter_complex", fc, "-map", "[vout]", "-map", "0:a?",
            "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "17",
            "-c:a", "copy", "-movflags", "+faststart", str(out_take),
        ]
    else:
        cmd = [
            "ffmpeg", "-y", "-v", "error", "-i", str(src_mp4),
            "-vf", base_vf,
            "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "17",
            "-c:a", "copy", "-movflags", "+faststart", str(out_take),
        ]

    res = subprocess.run(cmd, capture_output=True, text=True)
    if res.returncode != 0:
        return {"ok": False, "error": f"烘焙失败: {res.stderr[-400:]}"}

    # Register new cut in edit_list.json and compile via render_cut.py so contact sheet & meta stay 100% consistent
    edit_list = read_json(EDIT_LIST_PATH, {"project": "INKBLADE · 墨刃", "aspect_ratio": "21:9", "cuts": []})
    new_cut_spec = {
        "cut_id": new_cut_id,
        "title": title,
        "fps": int(src_meta.get("fps", 30)),
        "width": int(src_meta.get("width", 1680)),
        "height": int(src_meta.get("height", 720)),
        "changes_note": f"基于 {src_cut_id} 一键烘焙风格「{preset_names.get(preset, preset)}」（光晕 {int(hal*100)}% · 颗粒 {int(grn*100)}% · 暗部 {int(shd*100)}% · 暗角 {int(vig*100)}%）。",
        "checked_by_agent": [
            f"已基于 {src_cut_id} 离线烘焙风格 {preset_names.get(preset, preset)} 并生成独立母版",
            "已自动重建 4×3 接触表、首帧海报与音频响度核验",
        ],
        "not_checked_by_agent": [
            "主观色彩情绪与风格浓淡：请导演在 21:9 播放器与先前版本 A/B 对比确认"
        ],
        "takes": [
            {
                "take_id": f"take_{new_cut_id}_baked",
                "label": f"{preset_names.get(preset, preset)} 整片烘焙母版",
                "source": out_take_rel,
                "trim_head_frames": 0,
                "in_frame": 0,
                "out_frame": int(src_meta.get("total_frames", 450)),
                "engine": f"cpp-3d-styles-bake ({preset})",
            }
        ],
    }
    edit_list["cuts"] = [c for c in edit_list.get("cuts", []) if c["cut_id"] != new_cut_id]
    edit_list["cuts"].append(new_cut_spec)
    write_json(EDIT_LIST_PATH, edit_list)

    comp = subprocess.run(
        ["python3", str(PROJECT_DIR / "render_cut.py"), new_cut_id],
        cwd=str(PROJECT_DIR), capture_output=True, text=True,
    )
    if comp.returncode != 0:
        return {"ok": False, "error": f"render_cut.py 失败: {comp.stderr[-400:]}"}

    # Generate poster frame for new cut
    subprocess.run([
        "ffmpeg", "-y", "-v", "error",
        "-i", str(CUTS_DIR / f"{new_cut_id}.mp4"),
        "-frames:v", "1", "-q:v", "2", str(CUTS_DIR / f"{new_cut_id}_poster.jpg"),
    ], check=False)

    meta = read_json(CUTS_DIR / f"{new_cut_id}_meta.json", {})
    broadcast_event("cuts_updated", {"cut_id": new_cut_id, "meta": meta})
    return {"ok": True, "cut_id": new_cut_id, "meta": meta}


def bake_vfx_into_new_cut(params: dict) -> dict:
    """Render Nightglass Afterstrike 3D WebGL2 VFX + 48kHz stereo WAV audio offline onto a source Cut."""
    cuts = list_cuts()
    if not cuts:
        return {"ok": False, "error": "当前项目暂无可烘焙特效的基准版本"}
    src_cut_id = str(params.get("source_cut_id") or cuts[-1]["cut_id"])
    src_meta = next((c for c in cuts if c["cut_id"] == src_cut_id), cuts[-1])
    src_mp4 = PROJECT_DIR / src_meta["video_file"]
    if not src_mp4.exists():
        return {"ok": False, "error": f"找不到基准成片：{src_meta['video_file']}"}

    cues = params.get("cues")
    if not cues:
        saved = read_json(VFX_PATH, {"cues": []})
        cues = saved.get("cues", [])
    if not cues:
        return {"ok": False, "error": "请至少添加 1 条 Nightglass Afterstrike 3D 招式特效"}

    nums = []
    for c in cuts:
        m = re.search(r"(\d+)$", c["cut_id"])
        if m:
            nums.append(int(m.group(1)))
    next_num = (max(nums) + 1) if nums else 4
    new_cut_id = f"cut_{next_num:02d}"

    attack_names = {
        "silk-reaver": "绯红双斩",
        "paper-tempest": "折纸旋涡",
        "choir-rail": "蓝光贯炮",
        "fault-engine": "熔岩重砸",
        "thorn-rush": "荆棘花刺",
        "star-manta": "星鳐破浪",
        "split-second": "四月裂空",
        "razor-noon": "钴刺墨迹",
        "slipstitch": "银针撕裂",
        "crownfall": "链坠皇冠",
        "afterbell": "古钟七浪",
    }
    labels = " + ".join(attack_names.get(str(c.get("attack")), str(c.get("attack"))) for c in cues[:3])
    title = str(params.get("title") or f"Cut {next_num:02d} — 3D 特效 ({labels})")

    out_take_rel = f"takes/take_{new_cut_id}_afterstrike.mp4"
    out_take = PROJECT_DIR / out_take_rel
    spec_path = CUTS_DIR / f"_{new_cut_id}_vfx_spec.json"
    write_json(spec_path, {
        "source_mp4": str(src_mp4),
        "output_mp4": str(out_take),
        "cues": cues,
    })

    res = subprocess.run(
        ["node", str(VFX_BAKER), str(spec_path)],
        cwd=str(PLUGIN_ROOT),
        capture_output=True,
        text=True,
        timeout=240,
    )
    if res.returncode != 0:
        return {"ok": False, "error": f"3D 特效烘焙失败: {(res.stderr or res.stdout)[-400:]}"}

    bake_info = {}
    try:
        bake_info = json.loads(res.stdout.strip().splitlines()[-1])
    except Exception:
        pass

    edit_list = read_json(EDIT_LIST_PATH, {"project": "INKBLADE · 墨刃", "aspect_ratio": "21:9", "cuts": []})
    new_cut_spec = {
        "cut_id": new_cut_id,
        "title": title,
        "fps": int(src_meta.get("fps", 30)),
        "width": int(src_meta.get("width", 1680)),
        "height": int(src_meta.get("height", 720)),
        "changes_note": (
            f"基于 {src_cut_id} 叠加 Nightglass Afterstrike WebGL2 3D 招式特效（{labels}），"
            f"共渲染 {bake_info.get('active_vfx_frames', '?')}/{bake_info.get('frames_rendered', '?')} 帧并混入 48kHz 立体声合成音效。"
        ),
        "checked_by_agent": [
            f"已基于 {src_cut_id} 通过 Three.js WebGL2 逐帧渲染 3D 特效并滤色合成",
            f"已混入 Afterstrike 48kHz 立体声合成音效：{', '.join(bake_info.get('mixed_sounds', [])) or '静音'}",
            "已自动重建 4×3 接触表、首帧海报与峰值响度核验",
        ],
        "not_checked_by_agent": [
            "3D 刀光/粒子与 2D 原画击打节拍的主观融合感：请导演在 21:9 播放器逐帧抽查确认"
        ],
        "takes": [
            {
                "take_id": f"take_{new_cut_id}_afterstrike",
                "label": f"Afterstrike 3D 特效合成母版 ({labels})",
                "source": out_take_rel,
                "trim_head_frames": 0,
                "in_frame": 0,
                "out_frame": int(src_meta.get("total_frames", 108)),
                "engine": f"nightglass-afterstrike ({','.join(str(c.get('attack')) for c in cues)})",
            }
        ],
    }
    edit_list["cuts"] = [c for c in edit_list.get("cuts", []) if c["cut_id"] != new_cut_id]
    edit_list["cuts"].append(new_cut_spec)
    write_json(EDIT_LIST_PATH, edit_list)

    comp = subprocess.run(
        ["python3", str(PROJECT_DIR / "render_cut.py"), new_cut_id],
        cwd=str(PROJECT_DIR), capture_output=True, text=True,
    )
    if comp.returncode != 0:
        return {"ok": False, "error": f"render_cut.py 失败: {comp.stderr[-400:]}"}

    subprocess.run([
        "ffmpeg", "-y", "-v", "error",
        "-i", str(CUTS_DIR / f"{new_cut_id}.mp4"),
        "-frames:v", "1", "-q:v", "2", str(CUTS_DIR / f"{new_cut_id}_poster.jpg"),
    ], check=False)

    meta = read_json(CUTS_DIR / f"{new_cut_id}_meta.json", {})
    broadcast_event("cuts_updated", {"cut_id": new_cut_id, "meta": meta})
    return {"ok": True, "cut_id": new_cut_id, "bake": bake_info, "meta": meta}


def bake_satsuei_into_new_cut(params: dict) -> dict:
    """Bake Japanese Anime Photography ('Satsuei') native optical lighting derived from the real frame."""
    cuts = list_cuts()
    if not cuts:
        return {"ok": False, "error": "当前项目暂无可烘焙追光的基准版本"}
    src_cut_id = str(params.get("source_cut_id") or cuts[-1]["cut_id"])
    src_meta = next((c for c in cuts if c["cut_id"] == src_cut_id), cuts[-1])
    src_mp4 = PROJECT_DIR / src_meta["video_file"]
    if not src_mp4.exists():
        return {"ok": False, "error": f"找不到基准成片：{src_meta['video_file']}"}

    nums = []
    for c in cuts:
        m = re.search(r"(\d+)$", c["cut_id"])
        if m:
            nums.append(int(m.group(1)))
    next_num = (max(nums) + 1) if nums else 4
    new_cut_id = f"cut_{next_num:02d}"

    preset = str(params.get("preset") or "cinema_blade")
    preset_labels = {
        "cinema_blade": "剧场版刀芒追光",
        "warm_lantern": "雪夜灯笼体积光",
        "ova_contrast": "90年代OVA高反差光",
    }
    label = preset_labels.get(preset, preset)
    title = str(params.get("title") or f"Cut {next_num:02d} — {label} (Satsuei)")

    out_take_rel = f"takes/take_{new_cut_id}_satsuei.mp4"
    out_take = PROJECT_DIR / out_take_rel
    cmd = ["python3", str(SATSUEI_BAKER), str(src_mp4), str(out_take), "--preset", preset]
    for opt in ("streak", "bloom", "rays", "embers", "contrast"):
        if params.get(opt) is not None:
            cmd += [f"--{opt}", str(params[opt])]

    res = subprocess.run(cmd, cwd=str(PLUGIN_ROOT), capture_output=True, text=True, timeout=240)
    if res.returncode != 0:
        return {"ok": False, "error": f"原生追光烘焙失败: {(res.stderr or res.stdout)[-400:]}"}

    bake_info = {}
    try:
        bake_info = json.loads(res.stdout.strip().splitlines()[-1])
    except Exception:
        pass

    edit_list = read_json(EDIT_LIST_PATH, {"project": "INKBLADE · 墨刃", "aspect_ratio": "21:9", "cuts": []})
    new_cut_spec = {
        "cut_id": new_cut_id,
        "title": title,
        "fps": int(src_meta.get("fps", 30)),
        "width": int(src_meta.get("width", 1680)),
        "height": int(src_meta.get("height", 720)),
        "changes_note": (
            f"基于 {src_cut_id} 执行动漫摄影部原生追光（{label}）：自动隔离画面内真实刀锋闪光拉出宽银幕刀芒，"
            f"叠加灯笼/障子门双色温光学泛光与微弱雪夜体积光，零外挂贴片、保留原片清晰手绘线条与原声音效。"
        ),
        "checked_by_agent": [
            f"已基于 {src_cut_id} 逐帧锁定真实刀光与暖色灯笼光源（锚点 {bake_info.get('warm_anchor', [])}）",
            "已过滤 1-2px 飘雪噪点，确保仅真实刀锋与受击高光产生宽银幕光丝",
            "已保留原始音轨并自动重建 4×3 接触表与首帧海报",
        ],
        "not_checked_by_agent": [
            "剧场版光晕强度与暗部反差的主观观感：请导演与原版 cut_07 切换对比确认"
        ],
        "takes": [
            {
                "take_id": f"take_{new_cut_id}_satsuei",
                "label": f"动漫摄影原生追光母版 ({label})",
                "source": out_take_rel,
                "trim_head_frames": 0,
                "in_frame": 0,
                "out_frame": int(src_meta.get("total_frames", 108)),
                "engine": f"satsuei-native-light ({preset})",
            }
        ],
    }
    edit_list["cuts"] = [c for c in edit_list.get("cuts", []) if c["cut_id"] != new_cut_id]
    edit_list["cuts"].append(new_cut_spec)
    write_json(EDIT_LIST_PATH, edit_list)

    comp = subprocess.run(
        ["python3", str(PROJECT_DIR / "render_cut.py"), new_cut_id],
        cwd=str(PROJECT_DIR), capture_output=True, text=True,
    )
    if comp.returncode != 0:
        return {"ok": False, "error": f"render_cut.py 失败: {comp.stderr[-400:]}"}

    subprocess.run([
        "ffmpeg", "-y", "-v", "error",
        "-i", str(CUTS_DIR / f"{new_cut_id}.mp4"),
        "-frames:v", "1", "-q:v", "2", str(CUTS_DIR / f"{new_cut_id}_poster.jpg"),
    ], check=False)

    meta = read_json(CUTS_DIR / f"{new_cut_id}_meta.json", {})
    broadcast_event("cuts_updated", {"cut_id": new_cut_id, "meta": meta})
    return {"ok": True, "cut_id": new_cut_id, "bake": bake_info, "meta": meta}


def run_dsh_async(prompt: str, cut_id: str) -> None:
    """Invoke isolated dsh 0.3 + dsh-plugin-anime-director and stream real NDJSON events to the Studio UI."""
    try:
        if not DSH_RUNNER.exists():
            broadcast_event("dsh_error", {"message": "尚未安装隔离版 dsh 0.3 运行时，请先执行 scripts/install_dsh_plugin.sh"})
            return

        full_prompt = (
            f"当前导演在 InkBlade Studio 正在审看 `{cut_id}`。\n"
            f"导演指令：{prompt}\n"
            f"请优先调用你的导演插件工具获取真实项目状态/批注，按指令执行并简洁汇报结果。"
        )
        broadcast_event("dsh_start", {"prompt": prompt, "cut_id": cut_id})
        _DSH_HISTORY.append({"role": "user", "text": prompt, "ts": time.strftime("%H:%M:%S")})

        proc = subprocess.Popen(
            [str(DSH_RUNNER)],
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            cwd=str(PROJECT_DIR),
        )
        assert proc.stdin is not None and proc.stdout is not None
        proc.stdin.write(full_prompt + "\n")
        proc.stdin.close()

        assistant_chunks: list[str] = []
        tool_events: list[dict] = []

        for raw_line in proc.stdout:
            line = raw_line.strip()
            if not line:
                continue
            try:
                ev = json.loads(line)
            except Exception:
                continue

            etype = str(ev.get("type") or "")
            # Handle dsh 0.3 --json NDJSON stream variants cleanly
            if etype in ("assistant_delta", "text_delta", "content_delta", "text"):
                delta = str(ev.get("delta") or ev.get("text") or "")
                if delta:
                    assistant_chunks.append(delta)
                    broadcast_event("dsh_delta", {"delta": delta})
            elif etype in ("tool_call", "tool_use", "tool_start"):
                tname = str(ev.get("name") or ev.get("toolName") or ev.get("tool") or "tool")
                targs = ev.get("arguments") or ev.get("input") or {}
                item = {"tool": tname, "args": targs}
                tool_events.append(item)
                broadcast_event("dsh_tool", item)
            elif etype in ("tool_result", "tool_end"):
                tname = str(ev.get("name") or ev.get("toolName") or ev.get("tool") or "tool")
                broadcast_event("dsh_tool_done", {"tool": tname})
            elif etype in ("message", "assistant", "final", "turn_end", "result"):
                txt = ""
                if isinstance(ev.get("text"), str):
                    txt = ev["text"]
                elif isinstance(ev.get("content"), str):
                    txt = ev["content"]
                elif isinstance(ev.get("content"), list):
                    txt = "".join(str(b.get("text") or "") for b in ev["content"] if isinstance(b, dict))
                elif isinstance(ev.get("message"), dict):
                    mc = ev["message"].get("content")
                    if isinstance(mc, str):
                        txt = mc
                    elif isinstance(mc, list):
                        txt = "".join(str(b.get("text") or "") for b in mc if isinstance(b, dict))
                if txt and not assistant_chunks:
                    assistant_chunks.append(txt)
                    broadcast_event("dsh_delta", {"delta": txt})
            elif etype == "error":
                err_msg = str(ev.get("message") or ev.get("error") or line)
                broadcast_event("dsh_error", {"message": err_msg})

        rc = proc.wait(timeout=30)
        stderr_txt = (proc.stderr.read() if proc.stderr else "").strip()
        final_text = "".join(assistant_chunks).strip()
        if not final_text and rc != 0:
            final_text = f"dsh 执行返回错误 (code={rc})：{stderr_txt[-300:]}"
        elif not final_text:
            final_text = "已完成导演工具执行，请查看左侧时间轴与最新成片版本。"

        _DSH_HISTORY.append({"role": "assistant", "text": final_text, "tools": tool_events, "ts": time.strftime("%H:%M:%S")})
        broadcast_event("dsh_done", {"text": final_text, "tools": tool_events, "cuts": list_cuts()})
    except Exception as exc:
        broadcast_event("dsh_error", {"message": str(exc)})
    finally:
        if _DSH_BUSY.locked():
            _DSH_BUSY.release()


class StudioHandler(BaseHTTPRequestHandler):
    def log_message(self, fmt, *args):
        return

    def _send_json(self, obj: dict, status: int = 200) -> None:
        raw = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(raw)

    def _serve_file(self, target: Path) -> None:
        ctype, _ = mimetypes.guess_type(str(target))
        ctype = ctype or "application/octet-stream"
        size = target.stat().st_size
        rng = self.headers.get("Range")
        if rng and rng.startswith("bytes="):
            parts = rng[6:].split("-")
            start = int(parts[0]) if parts[0] else 0
            end = int(parts[1]) if len(parts) > 1 and parts[1] else size - 1
            end = min(end, size - 1)
            length = end - start + 1
            with target.open("rb") as f:
                f.seek(start)
                chunk = f.read(length)
            self.send_response(HTTPStatus.PARTIAL_CONTENT)
            self.send_header("Content-Type", ctype)
            self.send_header("Accept-Ranges", "bytes")
            self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
            self.send_header("Content-Length", str(length))
            self.end_headers()
            self.wfile.write(chunk)
            return

        data = target.read_bytes()
        self.send_response(HTTPStatus.OK)
        self.send_header("Content-Type", ctype)
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        path = urlparse(self.path).path

        if path in ("/", "/index.html"):
            return self._serve_file(STATIC_DIR / "index.html")

        if path == "/api/state":
            edit_list = read_json(EDIT_LIST_PATH, {})
            physics_qa = read_json(CUTS_DIR / "cut_02_physics_qa.json", {})
            cpp_qa = read_json(CUTS_DIR / "cut_03_cpp_qa.json", {})
            return self._send_json({
                "ok": True,
                "project": edit_list.get("project", "INKBLADE · 墨刃"),
                "aspect_ratio": edit_list.get("aspect_ratio", "21:9"),
                "cuts": list_cuts(),
                "notes": read_json(NOTES_PATH, {"comments": [], "verdicts": {}}),
                "look": read_json(LOOK_PATH, {"preset": "raw", "mode": 0, "halation": 0, "grain": 0, "shadow": 0, "vignette": 0}),
                "vfx": read_json(VFX_PATH, {"cues": []}),
                "physics_qa": physics_qa,
                "cpp_qa": cpp_qa,
                "dsh": {
                    "installed": DSH_RUNNER.exists(),
                    "plugin_name": "dsh-plugin-anime-director",
                    "plugin_version": "1.2.0",
                    "model": "deepseek-flash",
                    "busy": _DSH_BUSY.locked(),
                    "tools": [
                        "director_project_status",
                        "director_read_notes",
                        "director_add_note",
                        "director_set_look",
                        "director_trim_take",
                        "director_compile_cut",
                        "director_bake_look_cut",
                        "director_bake_satsuei_cut",
                        "director_set_vfx",
                        "director_bake_vfx_cut",
                    ],
                    "history": _DSH_HISTORY[-16:],
                    "plugin_root": str(PLUGIN_ROOT),
                    "project_dir": str(PROJECT_DIR),
                },
            })

        if path == "/api/dsh/stream":
            self.send_response(HTTPStatus.OK)
            self.send_header("Content-Type", "text/event-stream; charset=utf-8")
            self.send_header("Cache-Control", "no-cache")
            self.send_header("Connection", "keep-alive")
            self.end_headers()
            q: queue.Queue = queue.Queue(maxsize=120)
            with _SSE_LOCK:
                _SSE_CLIENTS.append(q)
            try:
                self.wfile.write(b": connected\n\n")
                self.wfile.flush()
                while True:
                    try:
                        msg = q.get(timeout=18)
                        line = f"data: {json.dumps(msg, ensure_ascii=False)}\n\n".encode("utf-8")
                        self.wfile.write(line)
                        self.wfile.flush()
                    except queue.Empty:
                        self.wfile.write(b": keepalive\n\n")
                        self.wfile.flush()
            except Exception:
                pass
            finally:
                with _SSE_LOCK:
                    if q in _SSE_CLIENTS:
                        _SSE_CLIENTS.remove(q)
            return

        # Serve project files (cuts/, assets/, takes/) safely
        rel = path.lstrip("/")
        for root in (STATIC_DIR, PROJECT_DIR):
            cand = (root / rel).resolve()
            if str(cand).startswith(str(root.resolve())) and cand.is_file():
                return self._serve_file(cand)

        return self._send_json({"ok": False, "error": "Not found"}, status=404)

    def do_POST(self):
        path = urlparse(self.path).path
        ln = int(self.headers.get("Content-Length", "0"))
        body = json.loads(self.rfile.read(ln).decode("utf-8") or "{}")

        if path == "/api/comment":
            notes = read_json(NOTES_PATH, {"comments": [], "verdicts": {}})
            cut_id = str(body.get("cut_id") or "cut_03")
            t_sec = float(body.get("timecode_sec") or 0.0)
            txt = str(body.get("note") or "").strip()
            if not txt:
                return self._send_json({"ok": False, "error": "批注不能为空"}, status=400)
            cut_meta = next((c for c in list_cuts() if c["cut_id"] == cut_id), {})
            mapped = map_timecode_to_take(cut_meta, t_sec)
            entry = {
                "id": f"c-{int(time.time()*1000)}",
                "cut_id": cut_id,
                "timecode_sec": round(t_sec, 2),
                "cut_frame": mapped["cut_frame"],
                "mapped_take": mapped["take_id"],
                "mapped_take_frame": mapped["take_frame"],
                "mapped_label": mapped["label"],
                "note": txt,
                "created_at": time.strftime("%Y-%m-%d %H:%M:%S"),
            }
            notes.setdefault("comments", []).append(entry)
            write_json(NOTES_PATH, notes)
            return self._send_json({"ok": True, "entry": entry, "notes": notes})

        if path == "/api/comment/delete":
            cid = str(body.get("id") or "")
            notes = read_json(NOTES_PATH, {"comments": [], "verdicts": {}})
            notes["comments"] = [c for c in notes.get("comments", []) if c.get("id") != cid]
            write_json(NOTES_PATH, notes)
            return self._send_json({"ok": True, "notes": notes})

        if path == "/api/verdict":
            notes = read_json(NOTES_PATH, {"comments": [], "verdicts": {}})
            cut_id = str(body.get("cut_id") or "cut_03")
            verdict = str(body.get("verdict") or "")
            notes.setdefault("verdicts", {})[cut_id] = verdict
            write_json(NOTES_PATH, notes)
            return self._send_json({"ok": True, "notes": notes})

        if path == "/api/look":
            body["saved_at"] = time.strftime("%Y-%m-%d %H:%M:%S")
            write_json(LOOK_PATH, body)
            return self._send_json({"ok": True, "look": body})

        if path == "/api/bake":
            res = bake_look_into_new_cut(body)
            return self._send_json(res, status=200 if res.get("ok") else 500)

        if path == "/api/vfx":
            body["saved_at"] = time.strftime("%Y-%m-%d %H:%M:%S")
            write_json(VFX_PATH, body)
            return self._send_json({"ok": True, "vfx": body})

        if path == "/api/bake-vfx":
            res = bake_vfx_into_new_cut(body)
            return self._send_json(res, status=200 if res.get("ok") else 500)

        if path == "/api/bake-satsuei":
            res = bake_satsuei_into_new_cut(body)
            return self._send_json(res, status=200 if res.get("ok") else 500)

        if path == "/api/dsh/run":
            prompt = str(body.get("prompt") or "").strip()
            cut_id = str(body.get("cut_id") or "cut_03")
            if not prompt:
                return self._send_json({"ok": False, "error": "请输入导演指令"}, status=400)
            if not _DSH_BUSY.acquire(blocking=False):
                return self._send_json({"ok": False, "error": "dsh 导演助手正在执行上一条指令，请稍候"}, status=409)
            threading.Thread(target=run_dsh_async, args=(prompt, cut_id), daemon=True).start()
            return self._send_json({"ok": True, "started": True})

        return self._send_json({"ok": False, "error": "Unknown route"}, status=404)


if __name__ == "__main__":
    server = ThreadingHTTPServer((HOST, PORT), StudioHandler)
    print(f"InkBlade Studio (dsh-plugin-anime-director) running at http://{HOST}:{PORT}", flush=True)
    server.serve_forever()
