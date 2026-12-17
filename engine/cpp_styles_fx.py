#!/usr/bin/env python3
"""
C++ 3D Styles Optical & Stylistic FX Engine (Python/NumPy port of petergpt/cpp-3d-styles)
Directly ports key optical & stylistic techniques from petergpt/cpp-3d-styles (MIT):
  1. finish.h  -> Multi-level pyramid halation/bloom (halfImage + multi-scale Gaussian/box blur)
                  + exact filmic shoulder curve: shoulder(v) = sqrt(sat((v*(2.27*v+0.036))/(v*(2.27*v+0.57)+0.177)))
  2. shutter.h -> Height-attenuated Grounded Umbra Contact Shadow: strength = 0.83 / (1 + 9.62 * height)
                  + 180-degree velocity shutter trail blending
  3. #110 Flash wall acrobatics -> Decaying high-contrast silhouette afterimage following sakuga impact flash
  4. #48 Ember stipple -> Glowing ember & cyan-trail point constellation preserving the defeated demon silhouette
                          before peeling apart in the wind
"""
from __future__ import annotations

import math
import random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter


def filmic_shoulder(v: np.ndarray) -> np.ndarray:
    """Exact filmic S-curve from petergpt/cpp-3d-styles films/night-shift/film01/blackout/town/finish.h."""
    v = np.maximum(0.0, v)
    num = v * (2.27 * v + 0.036)
    den = v * (2.27 * v + 0.57) + 0.177
    return np.sqrt(np.clip(num / np.maximum(den, 1e-6), 0.0, 1.0))


def apply_finish_optics(
    frame: Image.Image,
    halation: float = 0.55,
    bloom: float = 0.38,
    filmic_mix: float = 0.45,
    grain_amt: float = 0.018,
    vignette: float = 0.30,
    seed: int = 0,
) -> Image.Image:
    """
    Port of finish.h multi-level pyramid blur + warm 35mm halation + filmic shoulder curve.
    Operates in linear light space for physically authentic lantern/candle/blade bloom without washing out dark anime ink lines!
    """
    w, h = frame.size
    arr = np.asarray(frame, dtype=np.float32) / 255.0
    # sRGB -> approximate linear
    lin = arr * arr

    # Extract bright highlights (warm lantern, glowing shoji candle, cold-steel blade, white slash)
    lum = 0.2126 * lin[:, :, 0] + 0.7152 * lin[:, :, 1] + 0.0722 * lin[:, :, 2]
    hi_mask = np.clip((lum - 0.38) / 0.62, 0.0, 1.0)
    hi_rgb = lin * hi_mask[:, :, None]

    # Multi-level pyramid (1/4 tight bloom + 1/10 wide 35mm crimson-amber halation, exact finish.h Blur idea)
    hi_u8 = np.clip(hi_rgb * 255.0, 0, 255).astype(np.uint8)
    hi_im = Image.fromarray(hi_u8, mode="RGB")

    # Level 1: crisp 1/4 bloom (blade specular + lantern core)
    b1 = hi_im.resize((w // 4, h // 4), Image.Resampling.BILINEAR).filter(ImageFilter.GaussianBlur(radius=3.5))
    b1_up = np.asarray(b1.resize((w, h), Image.Resampling.BILINEAR), dtype=np.float32) / 255.0

    # Level 2: wide 1/10 35mm warm halation scatter (red/amber scatters wider through film emulsion!)
    b2 = hi_im.resize((w // 10, h // 10), Image.Resampling.BILINEAR).filter(ImageFilter.GaussianBlur(radius=5.0))
    b2_up = np.asarray(b2.resize((w, h), Image.Resampling.BILINEAR), dtype=np.float32) / 255.0
    halation_tint = np.array([1.28, 0.56, 0.26], dtype=np.float32)

    out_lin = lin + b1_up * (bloom * 0.65) + (b2_up * halation_tint) * (halation * 0.72)

    # Apply finish.h filmic shoulder curve (blended cleanly so cel blacks stay crisp and highlights roll off smoothly)
    filmic_srgb = filmic_shoulder(out_lin * 1.18)
    plain_srgb = np.sqrt(np.clip(out_lin, 0.0, 1.0))
    out = plain_srgb * (1.0 - filmic_mix) + filmic_srgb * filmic_mix

    # Subtle 35mm cinema radial vignette
    if vignette > 0.0:
        yy, xx = np.ogrid[:h, :w]
        nx = (xx - w * 0.5) / (w * 0.55)
        ny = (yy - h * 0.5) / (h * 0.60)
        r2 = nx * nx + ny * ny
        vig = 1.0 - vignette * np.clip(r2 - 0.35, 0.0, 1.2)
        out *= vig[:, :, None]

    # Fine analog 35mm monochrome luminance grain (organic, zero chroma confetti)
    if grain_amt > 0.0:
        rng = np.random.default_rng(seed)
        g = rng.normal(0.0, grain_amt, size=(h // 2, w // 2)).astype(np.float32)
        g_up = np.repeat(np.repeat(g, 2, axis=0), 2, axis=1)[:h, :w]
        out += g_up[:, :, None]

    return Image.fromarray(np.clip(out * 255.0, 0, 255).astype(np.uint8), mode="RGB")


def draw_shutter_contact_shadow(
    canvas_rgba: Image.Image,
    cx: float,
    cy: float,
    height_norm: float,
    rx_base: float = 95.0,
    ry_base: float = 22.0,
    tint: tuple[int, int, int] = (8, 13, 28),
) -> Image.Image:
    """
    Port of petergpt/cpp-3d-styles shutter.h tyreShadows():
      strength = 0.83 / (1 + 9.62 * height)
      radius expands softly as height increases!
    Anchors grounded feet with a crisp snow umbra and softens naturally when the demon is airborne.
    """
    h_clamped = max(0.0, float(height_norm))
    strength = 0.83 / (1.0 + 9.62 * h_clamped)
    rx = rx_base * (1.0 + 0.95 * h_clamped)
    ry = ry_base * (1.0 + 0.70 * h_clamped)
    blur_r = 4.0 + 26.0 * h_clamped

    ov = Image.new("RGBA", canvas_rgba.size, (0, 0, 0, 0))
    od = ImageDraw.Draw(ov)
    alpha_core = int(min(220, max(12, strength * 195)))
    od.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=(*tint, alpha_core))
    if h_clamped < 0.08:
        # Tight dark core right beneath sandals when firmly planted on snow
        od.ellipse([cx - rx * 0.58, cy - ry * 0.55, cx + rx * 0.58, cy + ry * 0.55], fill=(4, 8, 18, int(alpha_core * 0.85)))
    ov = ov.filter(ImageFilter.GaussianBlur(radius=blur_r))
    return Image.alpha_composite(canvas_rgba, ov)


def draw_split_brush_motion_trails(
    canvas_rgba: Image.Image,
    start_xy: tuple[float, float],
    end_xy: tuple[float, float],
    intensity: float,
    seed: int = 81,
) -> Image.Image:
    """
    Inspired by #81 Split brush ink (Red Bank) + shutter.h sweptBlade:
    Draws dry-brush split ink & cyan-steel shutter streaks trailing behind a rapid iaido slash.
    """
    if intensity <= 0.02:
        return canvas_rgba
    rng = random.Random(seed)
    ov = Image.new("RGBA", canvas_rgba.size, (0, 0, 0, 0))
    od = ImageDraw.Draw(ov)
    x0, y0 = start_xy
    x1, y1 = end_xy
    dx, dy = x1 - x0, y1 - y0
    nx, ny = -dy, dx
    ln = math.hypot(nx, ny) + 1e-6
    nx /= ln
    ny /= ln

    for i in range(14):
        off = rng.uniform(-34.0, 34.0)
        t_start = rng.uniform(0.02, 0.35)
        t_end = rng.uniform(0.65, 1.05)
        sx = x0 + dx * t_start + nx * off
        sy = y0 + dy * t_start + ny * off
        ex = x0 + dx * t_end + nx * off * 0.55
        ey = y0 + dy * t_end + ny * off * 0.55
        if i % 3 == 0:
            col = (14, 16, 24, int(155 * intensity))  # Split black sumi ink bristles
            w_px = rng.choice([2, 3, 4])
        else:
            col = (205, 238, 255, int(135 * intensity))  # Cold steel shutter streak
            w_px = rng.choice([1, 2])
        od.line([(sx, sy), (ex, ey)], fill=col, width=w_px)

    ov = ov.filter(ImageFilter.GaussianBlur(radius=0.8))
    return Image.alpha_composite(canvas_rgba, ov)


class EmberStippleCloud:
    """
    Inspired by #48 Ember stipple (One Flick):
    Samples points directly from the Origami Ink Demon's true RGBA silhouette so at Shot 4 t=0
    the dying ember constellation briefly preserves the demon's ghostly form before peeling apart
    into drifting wind embers and cyan blade-wake wisps!
    """

    def __init__(self, demon_rgba_proj: Image.Image, count: int = 240, shift_x: float = -340.0, seed: int = 48):
        rng = np.random.default_rng(seed)
        arr = np.asarray(demon_rgba_proj)
        ys, xs = np.where(arr[:, :, 3] > 90)
        if len(xs) < count:
            xs = rng.uniform(350, 750, size=count)
            ys = rng.uniform(160, 580, size=count)
        else:
            idx = rng.choice(len(xs), size=count, replace=False)
            xs = xs[idx].astype(np.float32) + shift_x
            ys = ys[idx].astype(np.float32)

        self.x = xs.copy()
        self.y = ys.copy()
        self.vx = rng.uniform(22.0, 95.0, size=count).astype(np.float32)
        self.vy = rng.uniform(-75.0, -15.0, size=count).astype(np.float32)
        # Release delay: bottom/edge embers peel off first, torso silhouette holds ~0.55s!
        self.delay = rng.uniform(0.18, 0.72, size=count).astype(np.float32)
        self.size = rng.uniform(1.8, 4.4, size=count).astype(np.float32)
        self.phase = rng.uniform(0.0, 6.28, size=count).astype(np.float32)
        # Palette: glowing orange-red embers + few cyan blade-wake sparks (#48 signature!)
        self.kind = rng.choice([0, 0, 0, 1, 2], size=count)  # 0=ember, 1=charcoal paper, 2=cyan escape wisp

    def step_and_draw(self, canvas_rgba: Image.Image, t: float, dt: float, wind: float) -> Image.Image:
        ov = Image.new("RGBA", canvas_rgba.size, (0, 0, 0, 0))
        od = ImageDraw.Draw(ov)
        for i in range(len(self.x)):
            age = t - float(self.delay[i])
            if age > 0.0:
                # Aerodynamic peeling once released from silhouette
                self.vx[i] += (95.0 * wind + 35.0 * math.sin(t * 3.1 + self.phase[i]) - self.vx[i]) * 1.9 * dt
                self.vy[i] += (-48.0 + 22.0 * math.cos(t * 2.4 + self.phase[i]) - self.vy[i]) * 1.6 * dt
                self.x[i] += self.vx[i] * dt
                self.y[i] += self.vy[i] * dt
            else:
                # Subtle trembling glow while silhouette still holds together
                self.x[i] += math.sin(t * 14.0 + self.phase[i]) * 0.35
                self.y[i] += math.cos(t * 12.0 + self.phase[i]) * 0.25

            life = max(0.0, 1.0 - max(0.0, age) / 2.65)
            if life <= 0.02:
                continue
            flick = 0.75 + 0.25 * math.sin(t * 18.0 + self.phase[i])
            a = int(min(255, 245 * life * flick))
            px, py, r = float(self.x[i]), float(self.y[i]), float(self.size[i])
            k = int(self.kind[i])
            if k == 0:
                # Warm glowing ember with soft outer halo
                od.ellipse([px - r * 2.1, py - r * 2.1, px + r * 2.1, py + r * 2.1], fill=(255, 78, 28, int(a * 0.35)))
                od.ellipse([px - r, py - r, px + r, py + r], fill=(255, 205, 110, a))
            elif k == 1:
                # Crisp dark sumi-ash paper fleck
                od.rectangle([px - r, py - r * 0.7, px + r, py + r * 0.7], fill=(28, 26, 32, int(a * 0.85)))
            else:
                # #48 cyan blade-wake escape streak
                od.line([(px, py), (px - self.vx[i] * 0.08, py - self.vy[i] * 0.08)], fill=(155, 232, 255, int(a * 0.78)), width=2)

        return Image.alpha_composite(canvas_rgba, ov)
