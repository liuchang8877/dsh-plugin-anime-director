#!/usr/bin/env node
/**
 * bake_afterstrike_vfx.mjs — Zero-dependency offline WebGL2 3D VFX & Stereo Audio Baker
 * Renders Nightglass Afterstrike Three.js attacks frame-by-frame via headless Chrome GPU CDP,
 * composites them onto a source MP4 via FFmpeg (screen glow or alpha overlay), and mixes
 * synchronized 48 kHz stereo synthesized WAV effects with soft limiting.
 *
 * Usage:
 *   node engine/bake_afterstrike_vfx.mjs <spec.json>
 *
 * spec.json:
 *   {
 *     "source_mp4": "/path/to/cut_07.mp4",
 *     "output_mp4": "/path/to/take_cut_08_vfx.mp4",
 *     "cues": [ { "attack": "silk-reaver", "start_sec": 0.35, "speed": 1.9, ... } ]
 *   }
 */
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { spawn, execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __DIR = path.dirname(fileURLToPath(import.meta.url));
const PLUGIN_ROOT = path.resolve(__DIR, "..");
const STATIC_DIR = path.join(PLUGIN_ROOT, "studio", "static");
const SOUNDS_DIR = path.join(STATIC_DIR, "vendor", "afterstrike", "sounds");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".wav": "audio/wav",
  ".png": "image/png",
  ".jpg": "image/jpeg",
};

function findChrome() {
  const candidates = [
    process.env.CHROME_BIN,
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/usr/bin/google-chrome",
  ].filter(Boolean);
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  // Fallback to HyperFrames cached Chrome if present
  const hfChromeDir = path.join(os.homedir(), ".cache", "hyperframes", "chrome");
  if (fs.existsSync(hfChromeDir)) {
    const stack = [hfChromeDir];
    while (stack.length) {
      const cur = stack.pop();
      for (const ent of fs.readdirSync(cur, { withFileTypes: true })) {
        const full = path.join(cur, ent.name);
        if (ent.isDirectory()) stack.push(full);
        else if (ent.name === "Google Chrome for Testing" || ent.name === "chrome") return full;
      }
    }
  }
  throw new Error("未找到可用的 Chrome/Chromium 可执行文件，请设置 CHROME_BIN 环境变量。");
}

function probeVideo(mp4Path) {
  const raw = execFileSync(
    "ffprobe",
    [
      "-v", "error",
      "-show_entries", "format=duration",
      "-show_entries", "stream=codec_type,width,height,r_frame_rate,nb_frames",
      "-of", "json",
      mp4Path,
    ],
    { encoding: "utf8" }
  );
  const info = JSON.parse(raw);
  const vStream = (info.streams || []).find((s) => s.codec_type === "video");
  const aStream = (info.streams || []).find((s) => s.codec_type === "audio");
  if (!vStream) throw new Error(`视频流缺失: ${mp4Path}`);
  const [num, den] = String(vStream.r_frame_rate || "30/1").split("/").map(Number);
  const fps = den ? num / den : 30;
  const duration = Number(info.format?.duration || 3.6);
  const nbFrames = Number(vStream.nb_frames) || Math.max(1, Math.round(duration * fps));
  return {
    width: Number(vStream.width),
    height: Number(vStream.height),
    fps,
    duration,
    nbFrames,
    hasAudio: Boolean(aStream),
  };
}

function startStaticServer() {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const urlPath = (req.url || "/").split("?")[0].replace(/^\/+/, "");
      const filePath = path.resolve(STATIC_DIR, urlPath || "vfx_bake.html");
      if (!filePath.startsWith(STATIC_DIR) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        res.writeHead(404);
        res.end("Not found");
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
      fs.createReadStream(filePath).pipe(res);
    });
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve({ server, port: addr.port });
    });
  });
}

function launchChrome(chromeBin, width, height) {
  return new Promise((resolve, reject) => {
    const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "inkblade-vfx-chrome-"));
    const args = [
      "--headless=new",
      "--remote-debugging-port=0",
      `--user-data-dir=${userDataDir}`,
      "--no-first-run",
      "--no-default-browser-check",
      "--disable-background-networking",
      "--disable-extensions",
      "--disable-sync",
      "--mute-audio",
      "--enable-webgl",
      "--ignore-gpu-blocklist",
      ...(process.platform === "darwin" ? ["--use-gl=angle", "--use-angle=metal"] : []),
      `--window-size=${width},${height}`,
      "about:blank",
    ];
    const proc = spawn(chromeBin, args, { stdio: ["ignore", "pipe", "pipe"] });
    let stderrBuf = "";
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        proc.kill("SIGKILL");
        reject(new Error(`Chrome 启动超时: ${stderrBuf.slice(-400)}`));
      }
    }, 20000);

    proc.stderr.on("data", (chunk) => {
      stderrBuf += chunk.toString("utf8");
      const m = stderrBuf.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (m && !settled) {
        settled = true;
        clearTimeout(timer);
        const wsUrl = m[1];
        const portMatch = wsUrl.match(/:(\d+)\//);
        resolve({ proc, port: Number(portMatch[1]), userDataDir });
      }
    });
    proc.on("exit", (code) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        reject(new Error(`Chrome 提前退出 (code=${code}): ${stderrBuf.slice(-400)}`));
      }
    });
  });
}

class CDPClient {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.seq = 0;
    this.pending = new Map();
  }
  connect() {
    return new Promise((resolve, reject) => {
      this.ws = new WebSocket(this.wsUrl);
      this.ws.addEventListener("open", () => resolve());
      this.ws.addEventListener("error", (e) => reject(new Error(`CDP WS error: ${e.message || e}`)));
      this.ws.addEventListener("message", (ev) => {
        const msg = JSON.parse(String(ev.data));
        if (msg.id && this.pending.has(msg.id)) {
          const { res, rej } = this.pending.get(msg.id);
          this.pending.delete(msg.id);
          if (msg.error) rej(new Error(msg.error.message || JSON.stringify(msg.error)));
          else res(msg.result);
        }
      });
    });
  }
  send(method, params = {}) {
    const id = ++this.seq;
    return new Promise((res, rej) => {
      this.pending.set(id, { res, rej });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async evalJson(expression) {
    const r = await this.send("Runtime.evaluate", {
      expression,
      returnByValue: true,
      awaitPromise: true,
    });
    if (r.exceptionDetails) {
      throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text || "JS eval error");
    }
    return r.result?.value;
  }
  close() {
    try { this.ws?.close(); } catch {}
  }
}

function makeEmptyPng(width, height) {
  return execFileSync("ffmpeg", [
    "-v", "error",
    "-f", "lavfi",
    "-i", `color=c=black@0.0:s=${width}x${height}:d=0.04,format=rgba`,
    "-frames:v", "1",
    "-f", "image2pipe",
    "-vcodec", "png",
    "pipe:1",
  ]);
}

function buildAtempoChain(speed) {
  let s = Math.max(0.5, Math.min(4.0, Number(speed || 1)));
  const parts = [];
  while (s > 2.0) {
    parts.push("atempo=2.0");
    s /= 2.0;
  }
  while (s < 0.5) {
    parts.push("atempo=0.5");
    s *= 2.0;
  }
  parts.push(`atempo=${s.toFixed(4)}`);
  return parts.join(",");
}

async function main() {
  const t0 = Date.now();
  const specPath = process.argv[2];
  if (!specPath) throw new Error("Usage: node bake_afterstrike_vfx.mjs <spec.json>");
  const spec = JSON.parse(fs.readFileSync(specPath, "utf8"));
  const sourceMp4 = path.resolve(spec.source_mp4);
  const outputMp4 = path.resolve(spec.output_mp4);
  const cues = Array.isArray(spec.cues) ? spec.cues : [];
  if (!cues.length) throw new Error("cues 不能为空");
  fs.mkdirSync(path.dirname(outputMp4), { recursive: true });

  const meta = probeVideo(sourceMp4);
  const chromeBin = findChrome();
  const { server, port: httpPort } = await startStaticServer();
  let chrome = null;
  let cdp = null;

  try {
    chrome = await launchChrome(chromeBin, meta.width, meta.height);
    const targets = await fetch(`http://127.0.0.1:${chrome.port}/json/list`).then((r) => r.json());
    const pageTarget = targets.find((t) => t.type === "page") || targets[0];
    if (!pageTarget?.webSocketDebuggerUrl) throw new Error("无法获取 Chrome 页面调试通道");

    cdp = new CDPClient(pageTarget.webSocketDebuggerUrl);
    await cdp.connect();
    await cdp.send("Page.enable");
    await cdp.send("Runtime.enable");
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: meta.width,
      height: meta.height,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await cdp.send("Page.navigate", { url: `http://127.0.0.1:${httpPort}/vfx_bake.html` });

    // Wait for ES modules & Three.js overlay to finish booting
    let ready = false;
    for (let i = 0; i < 120; i++) {
      ready = await cdp.evalJson("Boolean(window.__bakeReady)");
      if (ready) break;
      await new Promise((r) => setTimeout(r, 100));
    }
    if (!ready) throw new Error("vfx_bake.html 加载超时");

    const initRes = await cdp.evalJson(
      `window.__bakeInit(${meta.width}, ${meta.height}, ${JSON.stringify(cues)})`
    );
    if (!initRes?.ok) throw new Error(`WebGL2 初始化失败: ${initRes?.error || "unknown"}`);

    // Default to pure-light planar RGB screen blend so characters underneath stay 100% crisp and unobstructed
    const useNormal = cues.length > 0 && cues.every((c) => c.blend === "normal");
    const soundCues = cues
      .filter((c) => c.sound !== false)
      .map((c) => ({ ...c, wav: path.join(SOUNDS_DIR, `${c.attack}.wav`) }))
      .filter((c) => fs.existsSync(c.wav));

    const ffArgs = [
      "-y", "-v", "error",
      "-i", sourceMp4,
      "-f", "image2pipe", "-vcodec", "png", "-framerate", String(meta.fps), "-i", "pipe:0",
    ];
    for (const sc of soundCues) {
      ffArgs.push("-i", sc.wav);
    }

    const filterParts = [];
    if (useNormal) {
      filterParts.push("[0:v][1:v]overlay=0:0:shortest=1,format=yuv420p[vout]");
    } else {
      // Alpha-composite pure light onto pure black in planar RGB (gbrp) so FFmpeg's
      // blend=screen runs in true RGB space (0 + base = base, zero color shift!).
      filterParts.push(
        `color=c=black:s=${meta.width}x${meta.height}:r=${meta.fps}[blk];` +
        `[blk][1:v]overlay=0:0:shortest=1,format=gbrp[vfx_rgb];` +
        `[0:v]format=gbrp[base];` +
        `[base][vfx_rgb]blend=all_mode=screen:shortest=1,format=yuv420p[vout]`
      );
    }

    let audioMap = [];
    if (soundCues.length > 0) {
      const mixLabels = [];
      if (meta.hasAudio) {
        filterParts.push(`[0:a]aformat=sample_rates=48000:channel_layouts=stereo,volume=1.0[a_base]`);
        mixLabels.push("[a_base]");
      }
      soundCues.forEach((sc, idx) => {
        const inIdx = 2 + idx;
        const delayMs = Math.max(0, Math.round(Number(sc.start_sec || 0) * 1000));
        const vol = Math.min(1.0, Math.max(0.0, Number(sc.volume ?? 0.55)));
        const tempo = buildAtempoChain(sc.speed ?? 1.6);
        filterParts.push(
          `[${inIdx}:a]aformat=sample_rates=48000:channel_layouts=stereo,${tempo},` +
          `volume=${vol.toFixed(2)},adelay=${delayMs}|${delayMs},` +
          `apad=whole_dur=${meta.duration.toFixed(3)}[a_vfx_${idx}]`
        );
        mixLabels.push(`[a_vfx_${idx}]`);
      });
      filterParts.push(
        `${mixLabels.join("")}amix=inputs=${mixLabels.length}:duration=first:normalize=0,` +
        `alimiter=limit=0.92:attack=2:release=40[aout]`
      );
      audioMap = ["-map", "[aout]", "-c:a", "aac", "-b:a", "192k", "-ar", "48000"];
    } else if (meta.hasAudio) {
      audioMap = ["-map", "0:a", "-c:a", "copy"];
    }

    ffArgs.push(
      "-filter_complex", filterParts.join(";"),
      "-map", "[vout]",
      ...audioMap,
      "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "17",
      "-t", meta.duration.toFixed(3),
      "-movflags", "+faststart",
      outputMp4
    );

    const ff = spawn("ffmpeg", ffArgs, { stdio: ["pipe", "pipe", "pipe"] });
    let ffErr = "";
    ff.stderr.on("data", (d) => { ffErr += d.toString("utf8"); });

    const emptyPng = makeEmptyPng(meta.width, meta.height);
    let activeFrames = 0;

    for (let f = 0; f < meta.nbFrames; f++) {
      const tSec = f / meta.fps;
      const b64 = await cdp.evalJson(`window.__bakeRenderFrame(${tSec.toFixed(6)})`);
      const buf = b64 ? Buffer.from(b64, "base64") : emptyPng;
      if (b64) activeFrames++;
      if (!ff.stdin.write(buf)) {
        await new Promise((resolve) => ff.stdin.once("drain", resolve));
      }
    }
    ff.stdin.end();

    const ffCode = await new Promise((resolve) => ff.on("close", resolve));
    if (ffCode !== 0) {
      throw new Error(`FFmpeg 合成失败 (code=${ffCode}): ${ffErr.slice(-500)}`);
    }

    console.log(JSON.stringify({
      ok: true,
      output_mp4: outputMp4,
      width: meta.width,
      height: meta.height,
      fps: meta.fps,
      frames_rendered: meta.nbFrames,
      active_vfx_frames: activeFrames,
      mixed_sounds: soundCues.map((s) => s.attack),
      elapsed_ms: Date.now() - t0,
    }));
  } finally {
    cdp?.close();
    try { chrome?.proc?.kill("SIGKILL"); } catch {}
    try { if (chrome?.userDataDir) fs.rmSync(chrome.userDataDir, { recursive: true, force: true }); } catch {}
    server.close();
  }
}

main().catch((err) => {
  console.error(JSON.stringify({ ok: false, error: err?.message || String(err) }));
  process.exit(1);
});
