#!/usr/bin/env python3
"""
bake_satsuei_light.py — Japanese Anime Photography ("Satsuei" / 撮影部) Native Optical Lighting Engine

Zero pasted 3D orbs or stickers! Every photon is physically derived from the actual 2D anime pixels:
  1. Temporal Motion-Flash Isolation (frame - static median background) automatically locks onto
     the REAL hand-drawn katana blade flash & impact burst — generating razor-thin cinema anamorphic
     horizontal lens streaks + subtle diagonal star glints strictly on the real blade & clash!
  2. Dual-Temperature Specular Bloom separates warm sources (lantern, shoji doorway, fire sparks)
     from cool sources (katana steel, snow speculars) for clean multi-scale linear optical glow.
  3. Subtle Directional Volumetric God-Rays spilling gently from the brightest warm practical lights
     (lantern / shoji screen) across the winter air — never washing out character linework.
  4. Subtle warm-lit floating snow dust motes + crisp 35mm filmic contrast toe so the finished cut
     looks strictly richer, deeper, and more theatrical than the raw cel pass.

Usage:
  python3 engine/bake_satsuei_light.py <source_mp4> <output_mp4> [--preset cinema_blade|warm_lantern|ova_contrast]
                                       [--streak 0.75] [--bloom 0.65] [--rays 0.45] [--embers 0.35]
"""
from __future__ import annotations

import argparse
import json
import math
import subprocess
import sys
import time
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

PRESETS = {
    "cinema_blade": {
        "label": "剧场版刀芒追光 (Satsuei)",
        "streak": 0.85,
        "bloom": 0.62,
        "rays": 0.38,
        "embers": 0.32,
        "contrast": 1.06,
    },
    "warm_lantern": {
        "label": "雪夜灯笼体积光 (Volumetric)",
        "streak": 0.55,
        "bloom": 0.78,
        "rays": 0.62,
        "embers": 0.45,
        "contrast": 1.04,
    },
    "ova_contrast": {
        "label": "90年代OVA高反差胶片光",
        "streak": 0.95,
        "bloom": 0.70,
        "rays": 0.32,
        "embers": 0.25,
        "contrast": 1.12,
    },
}


def probe_video(mp4_path: Path) -> dict:
    raw = subprocess.check_output(
        [
            "ffprobe", "-v", "error",
            "-show_entries", "format=duration",
            "-show_entries", "stream=codec_type,width,height,r_frame_rate,nb_frames",
            "-of", "json", str(mp4_path),
        ],
        text=True,
    )
    info = json.loads(raw)
    vs = next(s for s in info["streams"] if s["codec_type"] == "video")
    has_audio = any(s["codec_type"] == "audio" for s in info["streams"])
    num, den = [int(x) for x in str(vs.get("r_frame_rate", "30/1")).split("/")]
    fps = num / den if den else 30.0
    return {
        "width": int(vs["width"]),
        "height": int(vs["height"]),
        "fps": fps,
        "duration": float(info["format"]["duration"]),
        "has_audio": has_audio,
    }


def decode_frames(mp4_path: Path, width: int, height: int) -> list[np.ndarray]:
    proc = subprocess.Popen(
        [
            "ffmpeg", "-v", "error", "-i", str(mp4_path),
            "-f", "rawvideo", "-pix_fmt", "rgb24", "pipe:1",
        ],
        stdout=subprocess.PIPE,
    )
    assert proc.stdout is not None
    frame_bytes = width * height * 3
    frames: list[np.ndarray] = []
    while True:
        buf = proc.stdout.read(frame_bytes)
        if len(buf) < frame_bytes:
            break
        frames.append(np.frombuffer(buf, dtype=np.uint8).reshape((height, width, 3)).copy())
    proc.wait()
    return frames


def box_blur_1d_h(arr: np.ndarray, radius: int) -> np.ndarray:
    """Fast O(N) horizontal box blur (applied twice -> smooth triangular/Gaussian-like anamorphic streak)."""
    if radius <= 0:
        return arr
    pad = np.pad(arr, ((0, 0), (radius, radius), (0, 0)), mode="edge")
    cs = np.cumsum(pad, axis=1, dtype=np.float32)
    zero = np.zeros((arr.shape[0], 1, arr.shape[2]), dtype=np.float32)
    cs = np.concatenate([zero, cs], axis=1)
    k = 2 * radius + 1
    return (cs[:, k:, :] - cs[:, :-k, :]) / float(k)


def blur_rgb(arr: np.ndarray, radius: float, scale: int = 2) -> np.ndarray:
    """Fast downsampled Gaussian blur via Pillow returning full-res float32 [0..1+]."""
    h, w, _ = arr.shape
    sw, sh = max(2, w // scale), max(2, h // scale)
    peak = float(arr.max())
    if peak < 1e-5:
        return np.zeros_like(arr, dtype=np.float32)
    norm = np.clip(arr / max(peak, 1.0) * 255.0, 0, 255).astype(np.uint8)
    im = Image.fromarray(norm, mode="RGB").resize((sw, sh), Image.Resampling.BILINEAR)
    im = im.filter(ImageFilter.GaussianBlur(radius=max(0.5, radius / scale)))
    im = im.resize((w, h), Image.Resampling.BILINEAR)
    return (np.asarray(im, dtype=np.float32) / 255.0) * max(peak, 1.0)


def radial_god_rays(warm_mask: np.ndarray, cx: float, cy: float, steps: int = 12, spread: float = 0.24) -> np.ndarray:
    """Subtle directional volumetric rays radiating from warm practical light sources (lantern/shoji)."""
    h, w, _ = warm_mask.shape
    sw, sh = w // 4, h // 4
    small = np.asarray(
        Image.fromarray(np.clip(warm_mask * 255.0, 0, 255).astype(np.uint8)).resize((sw, sh), Image.Resampling.BILINEAR),
        dtype=np.float32,
    ) / 255.0

    yy, xx = np.mgrid[0:sh, 0:sw].astype(np.float32)
    ox, oy = cx * sw, cy * sh
    acc = np.zeros_like(small, dtype=np.float32)
    weight_sum = 0.0
    for i in range(1, steps + 1):
        frac = (i / steps) * spread
        sx = np.clip(np.round(xx + (ox - xx) * frac).astype(np.int32), 0, sw - 1)
        sy = np.clip(np.round(yy + (oy - yy) * frac).astype(np.int32), 0, sh - 1)
        w_i = (1.0 - i / (steps + 1.5)) ** 1.4
        acc += small[sy, sx] * w_i
        weight_sum += w_i
    acc /= max(weight_sum, 1e-5)

    # Soften rays so they read as silky winter mist, never sharp stripes
    ray_im = Image.fromarray(np.clip(acc * 255.0, 0, 255).astype(np.uint8))
    ray_im = ray_im.filter(ImageFilter.GaussianBlur(radius=5.0)).resize((w, h), Image.Resampling.BILINEAR)
    return np.asarray(ray_im, dtype=np.float32) / 255.0


def find_warm_anchor(bg_lin: np.ndarray) -> tuple[float, float]:
    """Automatically locate the dominant warm practical light (lantern / shoji doorway) in the scene."""
    h, w, _ = bg_lin.shape
    warm = np.clip((bg_lin[:, :, 0] - bg_lin[:, :, 2]) * bg_lin[:, :, 0], 0.0, 1.0)
    # Focus on top 2% warmest bright pixels
    thr = float(np.percentile(warm, 98.5))
    mask = np.where(warm >= max(thr, 0.08), warm, 0.0)
    s = float(mask.sum())
    if s < 1e-4:
        return (0.62, 0.34)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    cx = float((xx * mask).sum() / s) / w
    cy = float((yy * mask).sum() / s) / h
    return (cx, cy)


def make_subtle_embers(width: int, height: int, t_sec: float, impact_boost: float, seed: int = 2026) -> np.ndarray:
    """Delicate warm-lit winter snow-sparkle & fine ember dust (small, natural, never blobby)."""
    rng = np.random.default_rng(seed)
    n = 34
    base_x = rng.uniform(0.08, 0.92, n)
    base_y = rng.uniform(0.08, 0.88, n)
    vx = rng.uniform(-0.045, 0.025, n)
    vy = rng.uniform(0.035, 0.095, n)
    phase = rng.uniform(0, 6.28, n)
    warm_flag = rng.uniform(0, 1, n) < 0.45

    canvas = np.zeros((height // 2, width // 2, 3), dtype=np.float32)
    ch, cw, _ = canvas.shape
    for i in range(n):
        x = (base_x[i] + vx[i] * t_sec + 0.012 * math.sin(t_sec * 2.2 + phase[i])) % 1.0
        y = (base_y[i] + vy[i] * t_sec) % 1.0
        twinkle = 0.45 + 0.55 * (0.5 + 0.5 * math.sin(t_sec * 4.5 + phase[i]))
        amp = twinkle * (0.42 + impact_boost * 0.65)
        px = int(x * (cw - 4)) + 2
        py = int(y * (ch - 4)) + 2
        col = np.array([1.0, 0.72, 0.34], dtype=np.float32) if warm_flag[i] else np.array([0.82, 0.93, 1.0], dtype=np.float32)
        canvas[py - 1 : py + 2, px - 1 : px + 2] += col * (amp * 0.45)
        canvas[py, px] += col * (amp * 0.95)

    im = Image.fromarray(np.clip(canvas * 255.0, 0, 255).astype(np.uint8))
    im = im.filter(ImageFilter.GaussianBlur(radius=1.2)).resize((width, height), Image.Resampling.BILINEAR)
    return np.asarray(im, dtype=np.float32) / 255.0


def process_cut(
    source_mp4: Path,
    output_mp4: Path,
    preset: str = "cinema_blade",
    streak: float | None = None,
    bloom: float | None = None,
    rays: float | None = None,
    embers: float | None = None,
    contrast: float | None = None,
) -> dict:
    t0 = time.time()
    p = PRESETS.get(preset, PRESETS["cinema_blade"])
    k_streak = p["streak"] if streak is None else float(streak)
    k_bloom = p["bloom"] if bloom is None else float(bloom)
    k_rays = p["rays"] if rays is None else float(rays)
    k_embers = p["embers"] if embers is None else float(embers)
    k_contrast = p["contrast"] if contrast is None else float(contrast)

    meta = probe_video(source_mp4)
    w, h, fps = meta["width"], meta["height"], meta["fps"]
    frames = decode_frames(source_mp4, w, h)
    if not frames:
        raise RuntimeError(f"无法解码视频帧: {source_mp4}")

    # Compute static background median across sampled frames to isolate REAL moving sword/impact flashes!
    sample_idx = np.linspace(0, len(frames) - 1, min(19, len(frames)), dtype=int)
    bg_u8 = np.median(np.stack([frames[i] for i in sample_idx], axis=0), axis=0).astype(np.uint8)
    bg_f = bg_u8.astype(np.float32) / 255.0
    bg_lin = bg_f * bg_f
    bg_luma = 0.2126 * bg_f[:, :, 0] + 0.7152 * bg_f[:, :, 1] + 0.0722 * bg_f[:, :, 2]

    # Locate warm practical light anchor (lantern / shoji screen) & precompute subtle base god rays
    cx, cy = find_warm_anchor(bg_lin)
    warm_bg = np.clip((bg_f[:, :, 0] - bg_f[:, :, 2] * 0.85) * 1.4, 0.0, 1.0)
    warm_hi_bg = bg_lin * (warm_bg * np.clip((bg_luma - 0.55) / 0.45, 0.0, 1.0))[:, :, None]
    base_god_rays = radial_god_rays(warm_hi_bg, cx, cy, steps=12, spread=0.26)
    # Tint rays gently warm amber so they never turn gray or wash out blacks
    base_god_rays = base_god_rays * np.array([1.15, 0.84, 0.48], dtype=np.float32)[None, None, :]

    # Gentle cinematic edge vignette (keeps viewer eyes centered on the duel)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    nx = (xx / w - 0.5) * 2.0
    ny = (yy / h - 0.5) * 2.0
    r2 = nx * nx * 0.72 + ny * ny * 1.05
    vig = (1.0 - 0.16 * np.clip((r2 - 0.42) / 1.15, 0.0, 1.0))[:, :, None]

    output_mp4.parent.mkdir(parents=True, exist_ok=True)
    ff_cmd = [
        "ffmpeg", "-y", "-v", "error",
        "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{w}x{h}", "-r", f"{fps:.6f}", "-i", "pipe:0",
        "-i", str(source_mp4),
        "-map", "0:v:0",
    ]
    if meta["has_audio"]:
        ff_cmd += ["-map", "1:a:0", "-c:a", "copy"]
    ff_cmd += [
        "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "16",
        "-movflags", "+faststart", str(output_mp4),
    ]
    enc = subprocess.Popen(ff_cmd, stdin=subprocess.PIPE, stderr=subprocess.PIPE)
    assert enc.stdin is not None

    peak_flash_frames = 0

    for idx, fr_u8 in enumerate(frames):
        t_sec = idx / fps
        f = fr_u8.astype(np.float32) / 255.0
        lin = f * f
        luma = 0.2126 * f[:, :, 0] + 0.7152 * f[:, :, 1] + 0.0722 * f[:, :, 2]

        # 1. Temporal Motion-Flash Isolation: catches ONLY real moving bright blade slashes & impact bursts!
        diff_luma = np.clip(luma - bg_luma, 0.0, 1.0)
        # Require both high absolute brightness AND temporal emergence so static wall/snow never flares
        raw_peak = np.clip((luma - 0.66) / 0.34, 0.0, 1.0) * np.clip((diff_luma - 0.14) / 0.36, 0.0, 1.0)
        # 3x3 morphological erosion removes tiny 1-2px moving snow dots while keeping multi-pixel blade flashes!
        peak_im = Image.fromarray(np.clip(raw_peak * 255.0, 0, 255).astype(np.uint8), mode="L")
        peak_clean = peak_im.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(3))
        blade_peak_mask = np.asarray(peak_clean, dtype=np.float32) / 255.0
        flash_energy = float(blade_peak_mask.mean())
        impact_boost = min(1.0, flash_energy * 260.0)
        if impact_boost > 0.18:
            peak_flash_frames += 1

        # 2. Dual-temperature specular bloom (only truly bright highlights > 0.68)
        hi_mask = np.clip((luma - 0.68) / 0.32, 0.0, 1.0) ** 1.35
        warm_w = np.clip((f[:, :, 0] - f[:, :, 2]) * 2.2 + 0.15, 0.0, 1.0)
        cool_w = 1.0 - warm_w

        warm_src = lin * (hi_mask * warm_w)[:, :, None] * np.array([1.22, 0.86, 0.44], dtype=np.float32)
        cool_src = lin * (hi_mask * cool_w)[:, :, None] * np.array([0.76, 0.96, 1.24], dtype=np.float32)

        tight_bloom = blur_rgb(warm_src + cool_src, radius=5.0, scale=2)
        wide_bloom = blur_rgb(warm_src * 1.1 + cool_src * 0.85, radius=18.0, scale=4)

        # 3. Razor-thin Cinema Anamorphic Horizontal Streak strictly on moving blade/impact peaks!
        if k_streak > 0.01 and impact_boost > 0.02:
            # Tint streak by actual blade pixel color (icy steel blue on cold slash, amber-gold on fire cut!)
            blade_rgb = (lin * blade_peak_mask[:, :, None]) * np.array([1.05, 1.08, 1.22], dtype=np.float32)
            # Downsample vertically by 2 for crisp thin horizontal streak
            s1 = box_blur_1d_h(blade_rgb, radius=42)
            s1 = box_blur_1d_h(s1, radius=28)
            s2 = box_blur_1d_h(blade_rgb, radius=14)
            streak_layer = (s1 * 0.95 + s2 * 0.85) * k_streak
        else:
            streak_layer = 0.0

        # 4. Subtle volumetric tea-house rays + fine snow/ember sparkles
        ray_layer = base_god_rays * (k_rays * (0.28 + impact_boost * 0.16))
        if k_embers > 0.01:
            ember_layer = make_subtle_embers(w, h, t_sec, impact_boost) * (k_embers * 0.42)
        else:
            ember_layer = 0.0

        # Combine in linear light space with filmic shoulder rolloff (never clips highlights to ugly flat white!)
        # Slight shadow toe deepening keeps 90s hand-drawn ink lines super crisp and contrasty
        graded_lin = np.power(np.clip(lin, 0.0, 1.0), k_contrast) * vig
        light_add = (tight_bloom * 0.48 + wide_bloom * 0.34) * k_bloom + streak_layer + ray_layer + ember_layer

        # Soft highlight rolloff (Reinhard-like gentle shoulder only above 0.85 so colors stay saturated)
        out_lin = graded_lin + light_add * (1.0 - 0.32 * graded_lin)
        out_lin = out_lin / (1.0 + 0.12 * np.maximum(out_lin - 0.85, 0.0))
        out_srgb = np.sqrt(np.clip(out_lin, 0.0, 1.0))
        enc.stdin.write((out_srgb * 255.0 + 0.5).astype(np.uint8).tobytes())

    enc.stdin.close()
    err = enc.stderr.read().decode("utf-8", errors="replace") if enc.stderr else ""
    rc = enc.wait()
    if rc != 0:
        raise RuntimeError(f"FFmpeg 编码失败 (rc={rc}): {err[-400:]}")

    return {
        "ok": True,
        "preset": preset,
        "preset_label": p["label"],
        "output_mp4": str(output_mp4),
        "frames": len(frames),
        "blade_flash_frames": peak_flash_frames,
        "warm_anchor": [round(cx, 3), round(cy, 3)],
        "elapsed_ms": int((time.time() - t0) * 1000),
    }


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("source_mp4")
    ap.add_argument("output_mp4")
    ap.add_argument("--preset", default="cinema_blade", choices=list(PRESETS.keys()))
    ap.add_argument("--streak", type=float, default=None)
    ap.add_argument("--bloom", type=float, default=None)
    ap.add_argument("--rays", type=float, default=None)
    ap.add_argument("--embers", type=float, default=None)
    ap.add_argument("--contrast", type=float, default=None)
    args = ap.parse_args()

    res = process_cut(
        Path(args.source_mp4),
        Path(args.output_mp4),
        preset=args.preset,
        streak=args.streak,
        bloom=args.bloom,
        rays=args.rays,
        embers=args.embers,
        contrast=args.contrast,
    )
    print(json.dumps(res, ensure_ascii=False))


if __name__ == "__main__":
    main()
