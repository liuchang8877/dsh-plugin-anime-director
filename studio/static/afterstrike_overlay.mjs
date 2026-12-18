/**
 * InkBlade Studio × Nightglass Afterstrike WebGL2 3D Light & VFX Overlay Engine (v1.3 Pure Light)
 * Integrates all 11 procedural Three.js attacks from kevintngo/nightglass-afterstrike
 * with a default Pure Cinematic Light mode:
 *   - Translucent pure-light extraction (zero opaque stickers, zero black comic outlines, zero quad artifacts)
 *   - Cinema anamorphic streak + soft optical bloom in natural anime light temperatures:
 *     cold_steel (冰青剑光) / warm_gold (暖金残焰) / crimson_light (绯红刀芒) / original (原色光效)
 *   - True RGB screen-blend compositing so the hand-drawn characters remain 100% unobstructed
 */
import * as THREE from "three";
import { createAttack as createAttackII } from "/vendor/afterstrike/afterstrike-ii.mjs";
import { createAttack as createAttackIII } from "/vendor/afterstrike/afterstrike-iii.mjs";

export const VFX_CATALOG = [
  // Afterstrike II (6)
  { id: "silk-reaver",   name: "剑弧流光", en: "Silk Reaver",   set: "II",  duration: 5.0,  color: "#7dd3fc", desc: "双段刀弧流光 + 斜裂剑芒" },
  { id: "paper-tempest", name: "星火碎光", en: "Paper Tempest", set: "II",  duration: 5.0,  color: "#fbbf24", desc: "旋涡星火光屑 + 爆裂闪光" },
  { id: "choir-rail",    name: "光门贯束", en: "Choir Rail",    set: "II",  duration: 5.0,  color: "#38bdf8", desc: "三道光环聚能 + 贯穿光束" },
  { id: "fault-engine",  name: "震地炽光", en: "Fault Engine",  set: "II",  duration: 5.0,  color: "#fb923c", desc: "聚能下砸 + 地面炽烈裂光" },
  { id: "thorn-rush",    name: "三连穿刺光", en: "Thorn Rush",  set: "II",  duration: 5.0,  color: "#f87171", desc: "三段突刺光线 + 飘散光点" },
  { id: "star-manta",    name: "流光破浪", en: "Star Manta",    set: "II",  duration: 5.0,  color: "#22d3ee", desc: "星轨俯冲 + 气浪光晕" },
  // Afterstrike III (5)
  { id: "split-second",  name: "弯月斩芒", en: "Split Second",  set: "III", duration: 5.0,  color: "#fde047", desc: "四道弯月刀光瞬闪交错" },
  { id: "razor-noon",    name: "寒芒突闪", en: "Razor Noon",    set: "III", duration: 5.0,  color: "#60a5fa", desc: "三刃盘光轨 + 寒芒爆闪" },
  { id: "slipstitch",    name: "银丝闪线", en: "Slipstitch",    set: "III", duration: 4.25, color: "#f472b6", desc: "高速光丝绷紧 + 裂光瞬闪" },
  { id: "crownfall",     name: "光链冲击", en: "Crownfall",     set: "III", duration: 5.0,  color: "#facc15", desc: "四道光链聚拢 + 冲击光环" },
  { id: "afterbell",     name: "共振光波", en: "Afterbell",     set: "III", duration: 6.75, color: "#34d399", desc: "双段扩散光波 + 七道光柱" },
];

export const VFX_PALETTES = [
  { id: "cold_steel",    name: "冰青剑光", color: "#7dd3fc", desc: "冷月雪白光芯 + 冰青剑气晕光（最搭雪夜居合）" },
  { id: "warm_gold",     name: "暖金残焰", color: "#fbbf24", desc: "白炽高光 + 灯笼暖金光晕（自然融入茶屋暖光）" },
  { id: "crimson_light", name: "绯红刀芒", color: "#f87171", desc: "炽白核心 + 朱红残影光晕（呼应红羽织）" },
  { id: "original",      name: "原色光效", color: "#c084fc", desc: "保留 Afterstrike 原始高光色相" },
];

export const VFX_BY_ID = Object.fromEntries(VFX_CATALOG.map((item) => [item.id, item]));

export const INKBLADE_COMBO_PRESET = [
  {
    id: "vfx-inkblade-slash",
    attack: "silk-reaver",
    palette: "cold_steel",
    cel_style: false,
    step_fps: 24,
    ink_edge: 0.0,
    opacity: 0.74,
    start_sec: 0.40,
    speed: 1.95,
    scale: 0.80,
    yaw_deg: -16,
    offset_x: -0.30,
    offset_y: 0.15,
    intensity: 1.05,
    blend: "screen",
    sound: true,
    volume: 0.42,
  },
  {
    id: "vfx-inkblade-flash",
    attack: "split-second",
    palette: "warm_gold",
    cel_style: false,
    step_fps: 24,
    ink_edge: 0.0,
    opacity: 0.68,
    start_sec: 0.92,
    speed: 2.1,
    scale: 0.72,
    yaw_deg: 18,
    offset_x: -1.15,
    offset_y: 0.35,
    intensity: 1.0,
    blend: "screen",
    sound: true,
    volume: 0.38,
  },
];

const PALETTE_INDEX = {
  original: 0,
  cold_steel: 1,
  warm_gold: 2,
  crimson_light: 3,
};

const LIGHT_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const LIGHT_FRAG = /* glsl */ `
  precision highp float;
  uniform sampler2D uTex;
  uniform vec2 uRes;
  uniform int uPalette;     // 0=original, 1=cold_steel, 2=warm_gold, 3=crimson_light
  uniform float uCel;       // 0=pure cinematic light (default), 1=cel-shaded optional
  uniform float uOpacity;
  varying vec2 vUv;

  float lumOf(vec3 rgb) {
    float l = dot(rgb, vec3(0.299, 0.587, 0.114));
    float m = max(max(rgb.r, rgb.g), rgb.b);
    return max(l, m * 0.92);
  }

  vec3 mapLightColor(float e, vec3 rawRgb) {
    // Pure optical light gradient: dark->zero, mid->colored glow, core->incandescent white
    float g = smoothstep(0.06, 0.95, e);
    float core = smoothstep(0.55, 1.15, e);
    if (uPalette == 1) {
      // Cold Steel Sword Light (冰青剑光)
      vec3 outer = vec3(0.24, 0.62, 0.92);
      vec3 mid   = vec3(0.66, 0.90, 1.00);
      vec3 hot   = vec3(1.00, 1.00, 1.00);
      return mix(outer * g, mid, smoothstep(0.25, 0.75, g)) * g + hot * core * 0.65;
    } else if (uPalette == 2) {
      // Warm Gold Lantern / Ember Light (暖金残焰)
      vec3 outer = vec3(0.92, 0.42, 0.10);
      vec3 mid   = vec3(1.00, 0.76, 0.34);
      vec3 hot   = vec3(1.00, 0.97, 0.88);
      return mix(outer * g, mid, smoothstep(0.22, 0.74, g)) * g + hot * core * 0.62;
    } else if (uPalette == 3) {
      // Crimson Blade Glow (绯红刀芒)
      vec3 outer = vec3(0.88, 0.16, 0.14);
      vec3 mid   = vec3(1.00, 0.44, 0.28);
      vec3 hot   = vec3(1.00, 0.92, 0.84);
      return mix(outer * g, mid, smoothstep(0.22, 0.75, g)) * g + hot * core * 0.62;
    }
    return rawRgb * g;
  }

  void main() {
    vec2 px = 1.0 / uRes;
    vec3 c0 = texture2D(uTex, vUv).rgb;
    float e0 = lumOf(c0);

    // Cinema anamorphic horizontal light streak + soft radial optical bloom
    vec3 bloomSum = vec3(0.0);
    float bloomE = 0.0;

    // Wide horizontal anamorphic blade flare (5 taps each side)
    float hWeights[5];
    hWeights[0] = 0.20; hWeights[1] = 0.15; hWeights[2] = 0.10; hWeights[3] = 0.06; hWeights[4] = 0.03;
    for (int i = 1; i <= 5; i++) {
      float fi = float(i);
      float w = hWeights[i - 1];
      vec3 sL = texture2D(uTex, vUv - vec2(px.x * fi * 4.5, 0.0)).rgb;
      vec3 sR = texture2D(uTex, vUv + vec2(px.x * fi * 4.5, 0.0)).rgb;
      float eL = smoothstep(0.24, 1.0, lumOf(sL));
      float eR = smoothstep(0.24, 1.0, lumOf(sR));
      bloomE += (eL + eR) * w * 0.85;
      bloomSum += (sL * eL + sR * eR) * w * 0.85;
    }

    // Soft radial optical halo (2 rings, silky lens-flare falloff)
    vec2 dirs[8];
    dirs[0] = vec2( 1.0,  0.0); dirs[1] = vec2(-1.0,  0.0);
    dirs[2] = vec2( 0.0,  1.0); dirs[3] = vec2( 0.0, -1.0);
    dirs[4] = vec2( 0.7,  0.7); dirs[5] = vec2(-0.7,  0.7);
    dirs[6] = vec2( 0.7, -0.7); dirs[7] = vec2(-0.7, -0.7);
    for (int i = 0; i < 8; i++) {
      vec3 s1 = texture2D(uTex, vUv + dirs[i] * px * 6.0).rgb;
      vec3 s2 = texture2D(uTex, vUv + dirs[i] * px * 16.0).rgb;
      vec3 s3 = texture2D(uTex, vUv + dirs[i] * px * 30.0).rgb;
      float g1 = smoothstep(0.10, 0.90, lumOf(s1));
      float g2 = smoothstep(0.16, 0.95, lumOf(s2));
      float g3 = smoothstep(0.24, 1.00, lumOf(s3));
      bloomE += g1 * 0.11 + g2 * 0.075 + g3 * 0.04;
      bloomSum += s1 * g1 * 0.11 + s2 * g2 * 0.075 + s3 * g3 * 0.04;
    }

    // Silky pure-light core + optical glow (zero hard jagged edges, zero solid stickers)
    float sharpCore = smoothstep(0.10, 0.88, e0);
    float totalE = clamp(sharpCore * 0.72 + bloomE * 0.88, 0.0, 1.25);

    if (totalE < 0.006) discard;

    vec3 blendedRaw = c0 * sharpCore + bloomSum;
    vec3 lightRgb = mapLightColor(totalE, blendedRaw);

    if (uCel > 0.5) {
      float q = floor(clamp(totalE, 0.0, 1.0) * 3.0 + 0.35) / 3.0;
      lightRgb = mix(lightRgb, mapLightColor(q, blendedRaw), 0.45);
    }

    // Smooth translucent optical light output (composited via planar RGB screen blend)
    vec3 outRgb = clamp(lightRgb * uOpacity, 0.0, 1.0);
    float peak = max(max(outRgb.r, outRgb.g), outRgb.b);
    float outA = clamp(smoothstep(0.005, 0.65, peak), 0.0, 1.0);
    if (outA < 0.004) discard;
    gl_FragColor = vec4(outRgb, outA);
  }
`;

export class AfterstrikeOverlay {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.preserveDrawingBuffer = Boolean(options.preserveDrawingBuffer);
    this.enableAudio = options.enableAudio !== false;
    this.cues = [];
    this.instances = new Map();
    this.audioEls = new Map();
    this.lastTimeSec = -1;
    this.ready = false;
    this._initRenderer();
  }

  _initRenderer() {
    const gl = this.canvas.getContext("webgl2", {
      alpha: true,
      antialias: true,
      premultipliedAlpha: true,
      preserveDrawingBuffer: this.preserveDrawingBuffer,
      powerPreference: "high-performance",
    });
    if (!gl) {
      this.error = "WebGL2 不可用";
      return;
    }
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      context: gl,
      alpha: true,
      antialias: true,
      premultipliedAlpha: true,
      preserveDrawingBuffer: this.preserveDrawingBuffer,
    });
    this.renderer.autoClear = false;
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(1);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(36, 1680 / 720, 0.1, 160);
    this.camera.position.set(0, 6.2, 13.8);
    this.camera.lookAt(0, 1.05, 0);

    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.85);
    const dir = new THREE.DirectionalLight(0xfff1d6, 1.0);
    dir.position.set(6, 12, 8);
    this.scene.add(hemi, dir);

    this.rt = new THREE.WebGLRenderTarget(1680, 720, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type: THREE.UnsignedByteType,
      depthBuffer: true,
    });
    this.postScene = new THREE.Scene();
    this.postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.postMat = new THREE.ShaderMaterial({
      uniforms: {
        uTex: { value: this.rt.texture },
        uRes: { value: new THREE.Vector2(1680, 720) },
        uPalette: { value: 1 },
        uCel: { value: 0.0 },
        uOpacity: { value: 0.74 },
      },
      vertexShader: LIGHT_VERT,
      fragmentShader: LIGHT_FRAG,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.postQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.postMat);
    this.postScene.add(this.postQuad);

    this.ready = true;
  }

  resize(width, height) {
    if (!this.ready || !width || !height) return;
    const w = Math.max(2, Math.round(width));
    const h = Math.max(2, Math.round(height));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.renderer.setSize(w, h, false);
      this.rt.setSize(w, h);
      this.postMat.uniforms.uRes.value.set(w, h);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
    }
  }

  setCues(cues = []) {
    const clean = (Array.isArray(cues) ? cues : [])
      .filter((c) => c && VFX_BY_ID[c.attack])
      .map((c, idx) => {
        const pal = PALETTE_INDEX[c.palette] !== undefined ? c.palette : "cold_steel";
        return {
          id: String(c.id || `vfx-${idx}-${c.attack}`),
          attack: c.attack,
          palette: pal,
          cel_style: Boolean(c.cel_style),
          step_fps: Number(c.step_fps ?? 24),
          ink_edge: 0,
          opacity: Math.min(1.0, Math.max(0.15, Number(c.opacity ?? 0.74))),
          start_sec: Number(c.start_sec ?? 0),
          speed: Math.min(3.5, Math.max(0.35, Number(c.speed ?? 1.95))),
          scale: Math.min(2.5, Math.max(0.25, Number(c.scale ?? 0.78))),
          yaw_deg: Number(c.yaw_deg ?? 0),
          offset_x: Number(c.offset_x ?? 0),
          offset_y: Number(c.offset_y ?? 0.15),
          intensity: Math.min(2.5, Math.max(0.2, Number(c.intensity ?? 1.05))),
          blend: c.blend === "normal" ? "normal" : "screen",
          sound: c.sound !== false,
          volume: Math.min(1.0, Math.max(0.0, Number(c.volume ?? 0.42))),
        };
      });

    const nextIds = new Set(clean.map((c) => c.id));
    for (const [id, entry] of this.instances.entries()) {
      if (!nextIds.has(id)) {
        this.scene?.remove(entry.fx.root);
        try { entry.fx.dispose?.(); } catch {}
        this.instances.delete(id);
      }
    }
    for (const [id, aud] of this.audioEls.entries()) {
      if (!nextIds.has(id)) {
        try { aud.pause(); aud.src = ""; } catch {}
        this.audioEls.delete(id);
      }
    }

    this.cues = clean;
    for (const cue of this.cues) {
      this._ensureInstance(cue);
    }

    this.canvas.style.mixBlendMode = "screen";
    return this.cues;
  }

  _ensureInstance(cue) {
    if (!this.ready) return null;
    const key = `${cue.attack}:${cue.intensity.toFixed(2)}`;
    const existing = this.instances.get(cue.id);
    if (existing && existing.key === key) {
      this._applyTransform(existing.fx, cue);
      return existing.fx;
    }
    if (existing) {
      this.scene.remove(existing.fx.root);
      try { existing.fx.dispose?.(); } catch {}
      this.instances.delete(cue.id);
    }
    const spec = VFX_BY_ID[cue.attack];
    const factory = spec.set === "III" ? createAttackIII : createAttackII;
    const fx = factory(cue.attack, {
      scale: cue.scale,
      intensity: cue.intensity,
      seed: 20261218,
    });
    this._applyTransform(fx, cue);
    fx.root.visible = false;
    this.scene.add(fx.root);
    this.instances.set(cue.id, { attackId: cue.attack, fx, key });
    return fx;
  }

  _applyTransform(fx, cue) {
    fx.root.position.set(cue.offset_x, cue.offset_y, 0);
    fx.root.rotation.set(0, (cue.yaw_deg * Math.PI) / 180, 0);
    fx.root.scale.setScalar(cue.scale);
  }

  _getAudio(cue) {
    if (!this.enableAudio || !cue.sound) return null;
    let aud = this.audioEls.get(cue.id);
    const targetSrc = `/vendor/afterstrike/sounds/${cue.attack}.wav`;
    if (!aud) {
      aud = new Audio(targetSrc);
      aud.preload = "auto";
      this.audioEls.set(cue.id, aud);
    } else if (!aud.src.endsWith(targetSrc)) {
      aud.src = targetSrc;
    }
    return aud;
  }

  renderAt(timeSec) {
    if (!this.ready) return false;
    this.lastTimeSec = timeSec;

    for (const entry of this.instances.values()) {
      entry.fx.root.visible = false;
    }

    this.renderer.setRenderTarget(null);
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.clear(true, true, true);

    let anyActive = false;
    for (const cue of this.cues) {
      const spec = VFX_BY_ID[cue.attack];
      const fx = this._ensureInstance(cue);
      if (!fx) continue;

      const steppedSec =
        cue.step_fps > 0 && cue.step_fps < 23
          ? Math.floor(timeSec * cue.step_fps + 1e-4) / cue.step_fps
          : timeSec;
      const local = (steppedSec - cue.start_sec) * cue.speed;
      if (local <= 0.002 || local >= spec.duration - 0.002) continue;

      this._applyTransform(fx, cue);
      fx.root.visible = true;
      fx.seek(local);

      this.renderer.setRenderTarget(this.rt);
      this.renderer.setClearColor(0x000000, 0);
      this.renderer.clear(true, true, true);
      this.renderer.render(this.scene, this.camera);
      fx.root.visible = false;

      this.postMat.uniforms.uPalette.value = PALETTE_INDEX[cue.palette] ?? 1;
      this.postMat.uniforms.uCel.value = cue.cel_style ? 1.0 : 0.0;
      this.postMat.uniforms.uOpacity.value = cue.opacity;

      this.renderer.setRenderTarget(null);
      this.renderer.render(this.postScene, this.postCam);
      anyActive = true;
    }

    return anyActive;
  }

  syncAudio(timeSec, isPlaying, playbackRate = 1.0, muted = false) {
    if (!this.enableAudio) return;
    for (const cue of this.cues) {
      const spec = VFX_BY_ID[cue.attack];
      const aud = this._getAudio(cue);
      if (!aud) continue;
      const local = (timeSec - cue.start_sec) * cue.speed;
      const inRange = isPlaying && !muted && local >= 0 && local < spec.duration - 0.03;
      if (!inRange) {
        if (!aud.paused) aud.pause();
        continue;
      }
      aud.volume = cue.volume;
      aud.playbackRate = Math.min(4.0, Math.max(0.25, cue.speed * playbackRate));
      if (aud.paused) {
        try { aud.currentTime = Math.max(0, local); } catch {}
        aud.play().catch(() => {});
      } else if (Math.abs(aud.currentTime - local) > 0.22) {
        try { aud.currentTime = Math.max(0, local); } catch {}
      }
    }
  }

  stopAllAudio() {
    for (const aud of this.audioEls.values()) {
      try { aud.pause(); } catch {}
    }
  }

  dispose() {
    this.stopAllAudio();
    for (const entry of this.instances.values()) {
      this.scene?.remove(entry.fx.root);
      try { entry.fx.dispose?.(); } catch {}
    }
    this.instances.clear();
    this.rt?.dispose();
    this.postMat?.dispose();
    this.renderer?.dispose();
  }
}

window.InkBladeVFX = {
  VFX_CATALOG,
  VFX_PALETTES,
  VFX_BY_ID,
  INKBLADE_COMBO_PRESET,
  AfterstrikeOverlay,
};
window.dispatchEvent(new CustomEvent("inkblade-vfx-ready"));
