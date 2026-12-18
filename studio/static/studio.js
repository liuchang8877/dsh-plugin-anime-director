"use strict";

const $ = selector => document.querySelector(selector);
const $$ = selector => document.querySelectorAll(selector);

function el(tag, className = "", text = "") {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

// All icon paths are local. Data from the server is only inserted as text.
const paths = {
  screen: "M3 4h18v13H3zM8 21h8M12 17v4",
  image: "M3 3h18v18H3zM3 17l5-5 4 4 4-5 5 5M11 8a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
  grid: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  layers: "M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5",
  down: "M6 9l6 6 6-6",
  plug: "M13 3l-3 3m11 5-3 3M8 4l12 12M9 5l-4 4a6.9 6.9 0 0 0 10 10l4-4M6 18l-4 4",
  export: "M12 15V2m-5 5 5-5 5 5M4 13v6q0 2 2 2h12q2 0 2-2v-6",
  slate: "M3 10h18v10H3zM3 10 2 5l18-3 1 5zM7 5l4 4m3-5 4 4",
  sound: "M3 9h4l5-4v14l-5-4H3zM16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14",
  muted: "M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6",
  expand: "M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6",
  shrink: "M3 9h6V3m6 0v6h6m0 6h-6v6m-6 0v-6H3",
  zoom: "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6M7 10h6m-3-3v6",
  sliders: "M3 5h4m4 0h10M3 12h10m4 0h4M3 19h6m4 0h8M11 5a2 2 0 1 1-4 0 2 2 0 1 1 4 0m6 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0m-4 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
  save: "M3 3h14l4 4v14H3zM7 3v6h9V3M7 21v-8h10v8",
  close: "M6 6l12 12m0-12L6 18",
  play: "M6 4l14 8-14 8z", pause: "M6 4h4v16H6zM14 4h4v16h-4z",
  prev: "M5 5v14M19 5 9 12l10 7z", next: "M19 5v14M5 5l10 7-10 7z",
  speed: "M4 18a10 10 0 1 1 16 0H4zm8-4 5-6M5 11l1 .5M8 7l.5 1M12 6v1",
  check: "M4 12l5 5L20 6",
  edit: "m4 16 12-12a2.1 2.1 0 0 1 3 0l1 1a2.1 2.1 0 0 1 0 3L8 20l-5 1zM14 6l4 4",
  repeat: "M4 10a8 8 0 1 1 1 7M4 4v6h6",
  pin: "m14 3 7 7m-8-6-5 6H5l-2 2 9 9 2-2v-3l6-7M7.5 16.5 2 22",
  marker: "M5 3h14v12l-7 6-7-6z",
  comment: "M4 3h16q2 0 2 2v10q0 2-2 2H9l-6 4V5q0-2 1-2ZM7 8h10M7 12h6",
  mic: "M9 5a3 3 0 1 1 6 0v6a3 3 0 0 1-6 0zM5 10v1a7 7 0 0 0 14 0v-1M12 18v4m-3 0h6",
  director: "M10 3c1 6 2 8 8 9-6 1-7 3-8 9-1-6-2-8-8-9 6-1 7-3 8-9Zm9-2v6m-3-3h6m-3 12v5m-2.5-2.5h5",
  shield: "m12 2 8 3v6q0 7-8 11-8-4-8-11V5zM8 12l3 3 5-6",
  diagonal: "M6 18 18 6M7 6h11v11",
  brush: "M9 15 19 3q2-2 2 1L12 17M3 21c3-1 1-6 6-6a3 3 0 0 1 3 3c0 3-4 4-9 3Z",
  send: "M12 21V4m-7 7 7-7 7 7",
  eye: "M2 12q10-16 20 0-10 16-20 0ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  copy: "M9 9h12v12H9zM15 5V3H3v12h2",
  trash: "M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7",
  tool: "M13 5a5 5 0 0 0-1 6L3 19l2 2 8-9a5 5 0 0 0 7-6l-3 3-3-3 3-3a5 5 0 0 0-4 2z",
  spinner: "M21 12a9 9 0 1 1-9-9",
  spark: "M12 2l2.2 6.8L21 11l-6.8 2.2L12 20l-2.2-6.8L3 11l6.8-2.2z"
};

function icon(name) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  const path = document.createElementNS(ns, "path");
  svg.setAttribute("class", "icon");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.6");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("aria-hidden", "true");
  path.setAttribute("d", paths[name]);
  svg.append(path);
  return svg;
}
$$("[data-icon]").forEach(node => node.replaceWith(icon(node.dataset.icon)));

const player = $("#player");
const viewport = $("#viewport");
const fxCanvas = $("#fx-canvas");
const vfxCanvas = $("#vfx-canvas");
const picker = $("#cut-picker");
const contact = $("#contact-img");
const reference = $("#ref-img");
const noteInput = $("#note-input");
const track = $("#shot-track");
const feed = $("#chat-feed");
const command = $("#dsh-input");
const sheet = $("#plugin");

const state = {
  cuts: [], cut: null, notes: { comments: [], verdicts: {} }, dsh: null,
  view: "video", connected: false, busy: false, baking: false,
  vfxCues: [], vfxAttack: "silk-reaver", vfxSelected: null, bakingVfx: false
};

let toastTimer;
function notify(text) {
  clearTimeout(toastTimer);
  $("#toast").textContent = text;
  $("#toast").hidden = false;
  toastTimer = setTimeout(() => { $("#toast").hidden = true; }, 4200);
}

// Limit error handling to transport and the server's JSON envelope.
async function request(path, body) {
  let response;
  try {
    response = await fetch(path, body && {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body)
    });
    const data = await response.json();
    if (!response.ok || !data.ok) {
      notify(data.error || `请求失败 (HTTP ${response.status})`);
      return null;
    }
    return data;
  } catch (error) {
    notify(response ? `服务响应无法解析 (HTTP ${response.status})` : `无法连接工作台 · ${error.message}`);
    return null;
  }
}

const two = n => String(n).padStart(2, "0");
function timecode(sec, decimal = true) {
  const ticks = Math.round(sec * 10);
  return `${Math.floor(ticks / 600)}:${two(Math.floor(ticks / 10) % 60)}${decimal ? "." + ticks % 10 : ""}`;
}

const titles = {
  cut_01: "v1 先导样片",
  cut_02: "v2 物理防穿模",
  cut_03: "v3 胶片光晕",
  cut_07: "v7 老日漫一拍三",
  cut_08: "v8 原生追光版",
  cut_10: "v10 剧场版刀芒追光",
};
const version = cut => titles[cut.cut_id] || `${cut.cut_id} ${cut.title.replace(/^Cut \d+\s*—\s*/, "")}`;
const label = seg => (seg.label || seg.take_id).split("（")[0].trim();
const shotName = seg => label(seg).replace(/^镜\s*\d+\s*·\s*/, "").split(/\s+[+→]\s+/)[0];
const currentFrame = () => Math.min(state.cut.total_frames - 1, Math.floor(player.currentTime * state.cut.fps + .0001));
const clamp = (x, max) => Math.min(max, Math.max(0, x));

// Timeline. Use the same time origin for the ruler, cuts, markers and needle.
function buildTimeline(cut) {
  const duration = cut.duration_sec;
  const ruler = $("#ruler");
  const clips = $("#shot-blocks");
  ruler.replaceChildren();
  clips.replaceChildren();
  track.setAttribute("aria-valuemax", cut.total_frames - 1);
  const interval = Math.max(1, Math.round(duration / 5));
  const step = interval / 15;
  for (let i = 0; i * step <= duration; i++) {
    const sec = i * step;
    const tick = el("div", "tick");
    tick.style.left = sec / duration * 100 + "%";
    if (i % 5 === 0) tick.classList.add("second");
    if (i % 15 === 0) {
      tick.classList.add("major");
      tick.append(el("span", "", timecode(sec, false)));
    }
    ruler.append(tick);
  }

  cut.timeline_map.forEach((seg, index) => {
    const clip = el("div", "clip");
    clip.title = label(seg);
    const length = seg.cut_end_sec - seg.cut_start_sec;
    clip.style.left = seg.cut_start_sec / duration * 100 + "%";
    clip.style.width = `calc(${length / duration * 100}% - ${index === cut.timeline_map.length - 1 ? 0 : 2}px)`;
    const title = el("div", "clip-title");
    title.append(el("b", "", two(index + 1)), el("span", "", shotName(seg)), el("small", "", length.toFixed(1) + "s"));
    clip.append(title, el("canvas", "film"));
    clips.append(clip);
  });
}

// render_cut.py tiles 12 samples at 420 × 180 with 8 px margins and gutters.
// Crop each tile to fill its slot without stretching or seeking the player.
function drawFilmstrip() {
  if (!contact.naturalWidth || !state.cut || !track.clientWidth) return;
  const { timeline_map, duration_sec } = state.cut;
  $$(".film").forEach((canvas, index) => {
    const seg = timeline_map[index];
    const length = seg.cut_end_sec - seg.cut_start_sec;
    const count = Math.max(1, Math.round(length / duration_sec * 12));
    canvas.width = Math.round(canvas.clientWidth * devicePixelRatio);
    canvas.height = Math.round(canvas.clientHeight * devicePixelRatio);
    const ctx = canvas.getContext("2d");
    const width = canvas.width / count;
    const scale = Math.max(width / 420, canvas.height / 180);
    const sw = width / scale, sh = canvas.height / scale;
    for (let i = 0; i < count; i++) {
      const t = seg.cut_start_sec + (i + .5) * length / count;
      const tile = Math.floor(t * 12 / duration_sec);
      const x = 8 + (tile % 4) * 428 + (420 - sw) / 2;
      const y = 8 + Math.floor(tile / 4) * 188 + (180 - sh) / 2;
      ctx.drawImage(contact, x, y, sw, sh, Math.round(i * width), 0, Math.ceil(width), canvas.height);
    }
  });
}
contact.onload = drawFilmstrip;
new ResizeObserver(drawFilmstrip).observe(track);

let lastFrame = -1;
function updateReadout() {
  if (!state.cut) return;
  const { duration_sec, timeline_map, fps } = state.cut;
  const frame = currentFrame();
  const t = frame / fps;
  $("#playhead").style.left = clamp(player.currentTime / duration_sec * 100, 100) + "%";
  if (frame === lastFrame && !player.ended) return;
  lastFrame = frame;
  const index = timeline_map.findIndex(seg => seg.cut_start_frame <= frame && frame < seg.cut_end_frame);
  const tc = timecode(t);
  const shot = timeline_map[index];
  $("#hud-shot").textContent = shot ? `镜 ${two(index + 1)} · ${shotName(shot)}` : "时间轴外";
  $("#hud-tc").textContent = timecode(player.ended ? duration_sec : t);
  $("#hud-frame").textContent = "#" + String(frame).padStart(3, "0");
  $("#pin-note-btn span").textContent = "钉住 " + tc;
  noteInput.placeholder = `在 ${tc} 留下帧级修改意见…`;
  track.setAttribute("aria-valuenow", frame);
  track.setAttribute("aria-valuetext", `${tc}，第 ${frame} 帧`);
}

function seek(frame) {
  if (!state.cut) return;
  if (state.view !== "video") setView("video");
  player.pause();
  player.currentTime = clamp(Math.round(frame), state.cut.total_frames - 1) / state.cut.fps;
  updateReadout();
}
function scrub(event) {
  const rect = track.getBoundingClientRect();
  seek((event.clientX - rect.left) / rect.width * state.cut.total_frames);
}
track.onpointerdown = event => {
  if (!state.cut || event.button || !event.isPrimary) return;
  track.setPointerCapture(event.pointerId);
  scrub(event);
};
track.onpointermove = event => {
  if (track.hasPointerCapture(event.pointerId)) scrub(event);
};
track.onpointerup = event => {
  if (track.hasPointerCapture(event.pointerId)) track.releasePointerCapture(event.pointerId);
};

// Transport, image inspection and HUD
function togglePlayback() {
  if (!state.cut) return;
  if (state.view !== "video") setView("video");
  if (player.paused) {
    player.play().catch(error => {
      if (error.name !== "AbortError") notify("无法播放 · " + error.message);
    });
  } else player.pause();
}

function playbackIcon() {
  const name = player.paused ? "播放" : "暂停";
  const button = $("#play-btn");
  button.title = name + " (Space)";
  button.setAttribute("aria-label", name);
  button.replaceChildren(icon(player.paused ? "play" : "pause"));
  viewport.classList.toggle("playing", !player.paused);
}
let animation;
function paint() {
  updateReadout();
  renderFxFrame();
  renderVfxFrame();
  if (!player.paused) animation = requestAnimationFrame(paint);
}
player.onplay = player.onpause = () => {
  playbackIcon();
  if (player.paused) vfxOverlay?.stopAllAudio();
  cancelAnimationFrame(animation);
  paint();
};
player.onloadeddata = player.onseeked = () => {
  updateReadout();
  renderFxFrame();
  renderVfxFrame();
};
player.onerror = () => {
  if (state.cut) notify("无法载入成片 · " + state.cut.video_file);
};
contact.onerror = () => notify("无法载入镜头接触表");
reference.onerror = () => notify("无法载入设定参考表");
$("#play-btn").onclick = player.onclick = togglePlayback;
$("#prev-f").onclick = () => seek(currentFrame() - 1);
$("#next-f").onclick = () => seek(currentFrame() + 1);
$("#speed-btn").onclick = () => {
  player.defaultPlaybackRate = player.playbackRate = player.playbackRate === 1 ? .5 : 1;
  $("#speed-btn span").textContent = player.playbackRate.toFixed(1) + "x";
};
$("#sound").onclick = () => {
  player.muted = !player.muted;
  const button = $("#sound");
  button.title = player.muted ? "取消静音" : "静音";
  button.setAttribute("aria-label", button.title);
  button.replaceChildren(icon(player.muted ? "muted" : "sound"));
};
$("#fullscreen").hidden = !document.fullscreenEnabled;
$("#fullscreen").onclick = () => {
  const action = document.fullscreenElement ? document.exitFullscreen() : viewport.requestFullscreen();
  action.catch(error => notify(error.message));
};
document.onfullscreenchange = () => {
  const button = $("#fullscreen");
  button.title = document.fullscreenElement ? "退出全屏" : "全屏审片";
  button.setAttribute("aria-label", button.title);
  button.replaceChildren(icon(document.fullscreenElement ? "shrink" : "expand"));
};

function zoom(actual, x = .5, y = .5) {
  const box = $("#lightbox");
  box.classList.toggle("actual", actual);
  $("#zoom span").textContent = actual ? "适应窗口" : "100%";
  $("#zoom .icon").replaceWith(icon(actual ? "shrink" : "zoom"));
  box.scrollLeft = actual ? box.scrollWidth * x - box.clientWidth / 2 : 0;
  box.scrollTop = actual ? box.scrollHeight * y - box.clientHeight / 2 : 0;
}
$("#zoom").onclick = () => zoom(!$("#lightbox").classList.contains("actual"));
$("#lightbox").onclick = event => {
  const image = state.view === "ref" ? reference : contact;
  if (!image.naturalWidth) return;
  const rect = image.getBoundingClientRect();
  const scale = Math.min(rect.width / image.naturalWidth, rect.height / image.naturalHeight);
  const x = .5 + (event.clientX - rect.x - rect.width / 2) / (image.naturalWidth * scale);
  const y = .5 + (event.clientY - rect.y - rect.height / 2) / (image.naturalHeight * scale);
  zoom(!$("#lightbox").classList.contains("actual"), x, y);
};

function setView(view) {
  state.view = view;
  if (view !== "video") player.pause();
  $$("[data-view]").forEach(b => b.setAttribute("aria-pressed", b.dataset.view === view));
  viewport.hidden = view !== "video" || !state.cut;
  $("#stage-message").hidden = view !== "video" || !!state.cut;
  $("#lightbox").hidden = $("#zoom").hidden = view === "video";
  if (view === "ref" && !reference.src) reference.src = "/assets/ref_sheet_01.png";
  reference.hidden = view !== "ref";
  contact.hidden = view !== "contact";
  zoom(false);
  renderFxFrame();
  renderVfxFrame();
}
$$("[data-view]").forEach(button => button.onclick = () => setView(button.dataset.view));

function setTab(tab) {
  $$("[data-tab]").forEach(b => {
    b.setAttribute("aria-pressed", b.dataset.tab === tab);
    $("#" + b.dataset.tab).hidden = b.dataset.tab !== tab;
  });
  if (tab === "director") followChat();
}
$$("[data-tab]").forEach(button => button.onclick = () => setTab(button.dataset.tab));

// Notes and approval. The server rounds seconds to two decimals after mapping
// the source take. Use cut_frame for deterministic round trips.
function renderNotes() {
  const list = $("#notes"), pins = $("#pin-layer"), preview = $("#pin-preview");
  const notes = state.notes.comments.filter(c => c.cut_id === state.cut?.cut_id)
    .sort((a,b) => a.cut_frame - b.cut_frame);
  $("#note-cnt").textContent = notes.length;
  list.replaceChildren();
  pins.replaceChildren();
  preview.hidden = true;
  if (!notes.length) {
    const empty = el("div", "empty");
    empty.append(icon("pin"), el("strong", "", "这一版还没有批注"), el("span", "", "暂停在任意一帧，按 C 写下修改意见。"));
    list.append(empty);
  }
  for (const note of notes) {
    const tc = timecode(note.timecode_sec);
    const jump = () => seek(note.cut_frame);
    const marker = el("button", "marker");
    marker.setAttribute("aria-label", `${tc} · ${note.note}`);
    marker.style.left = clamp(note.cut_frame / state.cut.total_frames * 100, 100) + "%";
    marker.append(icon("marker"));
    marker.onclick = () => { preview.hidden = true; jump(); };
    marker.onmouseenter = marker.onfocus = () => {
      preview.textContent = tc + " · " + note.note;
      preview.hidden = false;
      preview.style.left = clamp(marker.offsetLeft - preview.offsetWidth / 2, track.clientWidth - preview.offsetWidth) + "px";
    };
    marker.onmouseleave = marker.onblur = () => { preview.hidden = true; };
    pins.append(marker);

    const card = el("article", "note");
    const link = el("button", "jump");
    const source = (note.mapped_label || note.mapped_take).split("（")[0];
    link.append(el("time", "", tc), el("small", "", `第 ${note.cut_frame} 帧`), el("p", "", note.note),
      el("small", "", `${source} · 源帧 #${note.mapped_take_frame}`));
    link.onclick = jump;
    const remove = el("button", "remove");
    remove.title = "删除批注";
    remove.setAttribute("aria-label", "删除批注");
    remove.append(icon("trash"));
    remove.onclick = () => updateNotes("/api/comment/delete", { id: note.id });
    card.append(link, remove);
    list.append(card);
  }
  $$("[data-v]").forEach(button => {
    button.setAttribute("aria-pressed", button.dataset.v === state.notes.verdicts[state.cut?.cut_id]);
  });
}

let savingNotes = false;
function noteControls() {
  $("#pin-note-btn").disabled = savingNotes || !state.cut || !noteInput.value.trim();
  $$("[data-v], .remove").forEach(button => button.disabled = savingNotes || !state.cut);
}

async function updateNotes(path, payload) {
  savingNotes = true;
  noteControls();
  const data = await request(path, payload);
  savingNotes = false;
  if (data) {
    state.notes = data.notes;
    renderNotes();
  }
  noteControls();
  return data;
}

$$("[data-v]").forEach(button => {
  button.onclick = () => updateNotes("/api/verdict", { cut_id: state.cut.cut_id, verdict: button.dataset.v });
});
function focusNote() {
  if (state.view !== "video") setView("video");
  player.pause();
  noteInput.focus();
}
$("#focus-note").onclick = focusNote;
noteInput.onfocus = () => player.pause();
noteInput.oninput = noteControls;
$("#note-bar").onsubmit = async event => {
  event.preventDefault();
  if ($("#pin-note-btn").disabled) return;
  player.pause();
  stopSpeech();
  const text = noteInput.value;
  const cut = state.cut;
  const data = await updateNotes("/api/comment", {
    cut_id: cut.cut_id, timecode_sec: currentFrame() / cut.fps, note: text.trim()
  });
  if (!data) return;
  if (noteInput.value === text) noteInput.value = "";
  noteControls();
  if (state.cut === cut) setTab("notes");
  notify("已钉住批注 · " + timecode(data.entry.timecode_sec));
};

const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
const mic = $("#mic-btn");
let speech = null;
function stopSpeech() {
  if (!speech) return;
  speech.onresult = null;
  speech.abort();
}
if (!Speech) {
  mic.disabled = true;
  mic.title = "当前浏览器不支持语音输入";
} else {
  mic.onclick = () => {
    if (speech) { speech.stop(); return; }
    focusNote();
    const prefix = noteInput.value;
    speech = new Speech();
    speech.lang = "zh-CN";
    speech.interimResults = true;
    speech.onstart = () => mic.setAttribute("aria-pressed", "true");
    speech.onresult = event => {
      noteInput.value = prefix + Array.from(event.results, result => result[0].transcript).join("");
      noteControls();
    };
    speech.onerror = event => {
      if (event.error !== "aborted") notify("语音输入失败 · " + event.error);
    };
    speech.onend = () => {
      speech = null;
      mic.setAttribute("aria-pressed", "false");
    };
    speech.start();
  };
}

function renderQA(cut, physics, aspect) {
  const foot = physics.ffd_foot_pin_residual_px;
  const overlap = physics.shot3_pre_impact_max_overlap_pct;
  $("#foot").textContent = foot == null ? "—" : Number(foot).toFixed(1) + " px";
  $("#overlap").textContent = overlap == null ? "—" : Number(overlap).toFixed(2) + "%";
  $("#volume").textContent = cut.max_volume ?? "—";
  $("#format").textContent = `${aspect} · ${cut.fps} fps`;
  $("#changes").textContent = cut.changes_note || "—";
  function checklist(selector, items, symbol) {
    $(selector).replaceChildren(...items.map(text => {
      const row = el("li");
      row.append(icon(symbol), el("span", "", text));
      return row;
    }));
  }
  checklist("#verified", cut.checked_by_agent, "check");
  checklist("#pending", cut.not_checked_by_agent, "eye");
}

// Optical preview. Keep the original presets and GLSL verbatim.
const PRESETS = {
  raw:      { mode: 0, halation: 0,  grain: 0,  shadow: 0,  vignette: 0 },
  finish35: { mode: 1, halation: 65, grain: 28, shadow: 25, vignette: 38 },
  ukiyo305: { mode: 2, halation: 25, grain: 52, shadow: 30, vignette: 34 },
  ink81:    { mode: 3, halation: 42, grain: 45, shadow: 55, vignette: 48 },
  ember48:  { mode: 4, halation: 85, grain: 22, shadow: 62, vignette: 52 },
};
let fx = { preset: "raw", ...PRESETS.raw };
let gl, glProg, glTex;
const glLoc = {};

function initWebGL2() {
  gl = fxCanvas.getContext("webgl2", { premultipliedAlpha: false, preserveDrawingBuffer: true });
  $("#fx-engine-lbl").textContent = gl ? "WebGL2 实时预览" : "CSS 近似预览 · 不含颗粒和暗角";
  if (!gl) return;
  const vs = `#version 300 es
    in vec2 a_pos; out vec2 v_uv;
    void main() { v_uv = vec2(a_pos.x * 0.5 + 0.5, 0.5 - a_pos.y * 0.5); gl_Position = vec4(a_pos, 0.0, 1.0); }`;
  const fs = `#version 300 es
    precision highp float;
    uniform sampler2D u_tex; uniform vec2 u_res; uniform int u_mode;
    uniform float u_halation, u_grain, u_shadow, u_vignette, u_time;
    in vec2 v_uv; out vec4 outColor;
    float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
    vec3 shoulder(vec3 v) { v = max(v, vec3(0.0)); return sqrt(clamp((v*(2.27*v+0.036))/max(v*(2.27*v+0.57)+0.177, vec3(1e-5)), 0.0, 1.0)); }
    float hash12(vec2 p) { vec3 p3 = fract(vec3(p.xyx)*0.1031); p3 += dot(p3, p3.yzx+33.33); return fract((p3.x+p3.y)*p3.z); }
    void main() {
      vec2 px = 1.0 / u_res;
      vec3 base = texture(u_tex, v_uv).rgb;
      vec3 lin = base * base;
      if (u_halation > 0.01) {
        vec2 offs[8] = vec2[8](vec2(1,0),vec2(-1,0),vec2(0,1),vec2(0,-1),vec2(.707,.707),vec2(-.707,.707),vec2(.707,-.707),vec2(-.707,-.707));
        vec3 glow = vec3(0.0);
        for (int i=0;i<8;i++) {
          vec3 s1 = texture(u_tex, v_uv + offs[i]*px*9.0).rgb; s1*=s1;
          vec3 s2 = texture(u_tex, v_uv + offs[i]*px*22.0).rgb; s2*=s2;
          glow += s1*smoothstep(0.36,0.95,luma(s1))*0.10 + s2*smoothstep(0.36,0.95,luma(s2))*vec3(1.35,0.52,0.24)*0.14;
        }
        lin += glow * u_halation * 1.15;
      }
      vec3 col = sqrt(clamp(lin, 0.0, 1.0));
      if (u_mode == 1) col = mix(col, shoulder(lin * 1.18), 0.72);
      else if (u_mode == 2) {
        float gx = luma(texture(u_tex, v_uv+vec2(px.x,0)).rgb) - luma(texture(u_tex, v_uv-vec2(px.x,0)).rgb);
        float gy = luma(texture(u_tex, v_uv+vec2(0,px.y)).rgb) - luma(texture(u_tex, v_uv-vec2(0,px.y)).rgb);
        float edge = smoothstep(0.11, 0.34, length(vec2(gx, gy)));
        col = mix(col, (floor(col*9.0+0.5)/9.0)*vec3(0.95,0.91,0.82), 0.52) + (hash12(floor(v_uv*u_res*vec2(0.35,1.4)))-0.5)*0.08;
        col = mix(col, vec3(0.05,0.06,0.10), edge*0.65);
      } else if (u_mode == 3) {
        float ink = smoothstep(0.14, 0.82, luma(col));
        float redPop = smoothstep(0.14, 0.38, col.r - max(col.g, col.b)*0.85);
        col = mix(mix(vec3(0.04,0.05,0.08), vec3(0.94,0.92,0.87), ink), col*vec3(1.22,0.92,0.88), redPop);
      } else if (u_mode == 4) {
        vec3 f = shoulder(lin * 1.28);
        float rw = smoothstep(0.10, 0.40, f.r - f.b*0.8);
        col = pow(f, vec3(1.18)) + vec3(0.35,0.09,0.02)*rw*0.45;
      }
      if (u_shadow > 0.01) col *= mix(1.0, smoothstep(0.0, 0.42, luma(col)), u_shadow * 0.55);
      if (u_vignette > 0.01) { vec2 d = (v_uv-0.5)*vec2(1.18,1.0); col *= 1.0 - u_vignette*0.92*smoothstep(0.18,0.85,dot(d,d)*1.45); }
      if (u_grain > 0.01) col += (hash12(v_uv*u_res + fract(u_time*17.3)*100.0)-0.5)*u_grain*0.14;
      outColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }`;
  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    return shader;
  }
  glProg = gl.createProgram();
  gl.attachShader(glProg, compile(gl.VERTEX_SHADER, vs));
  gl.attachShader(glProg, compile(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(glProg);
  if (!gl.getProgramParameter(glProg, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(glProg));
  gl.useProgram(glProg);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,1,1]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(glProg, "a_pos");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  glTex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, glTex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  for (const key of ["res", "mode", "halation", "grain", "shadow", "vignette", "time"]) {
    glLoc[key] = gl.getUniformLocation(glProg, "u_" + key);
  }
}

function renderFxFrame() {
  const active = fx.mode || fx.halation || fx.grain || fx.shadow || fx.vignette;
  if (state.view !== "video" || !active) {
    fxCanvas.hidden = true;
    player.style.filter = "none";
    return;
  }
  if (!gl) {
    fxCanvas.hidden = true;
    const hal = fx.halation/100, shd = fx.shadow/100;
    const m = fx.mode===2 ? "sepia(0.28) contrast(1.18) saturate(1.25)" : fx.mode===3 ? "grayscale(0.88) contrast(1.42)" : fx.mode===4 ? "contrast(1.32) saturate(1.28)" : "contrast(1.10)";
    player.style.filter = `${m} brightness(${(1+hal*0.14-shd*0.10).toFixed(2)})`;
    return;
  }
  player.style.filter = "none";
  if (player.readyState < 2) return;
  fxCanvas.hidden = false;
  gl.viewport(0, 0, fxCanvas.width, fxCanvas.height);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, player);
  gl.uniform2f(glLoc.res, fxCanvas.width, fxCanvas.height);
  gl.uniform1i(glLoc.mode, fx.mode);
  gl.uniform1f(glLoc.halation, fx.halation / 100);
  gl.uniform1f(glLoc.grain, fx.grain / 100);
  gl.uniform1f(glLoc.shadow, fx.shadow / 100);
  gl.uniform1f(glLoc.vignette, fx.vignette / 100);
  gl.uniform1f(glLoc.time, player.currentTime);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
}

fxCanvas.addEventListener("webglcontextlost", event => {
  event.preventDefault();
  gl = null;
  $("#fx-engine-lbl").textContent = "CSS 近似预览 · 图形上下文已丢失";
  renderFxFrame();
});
fxCanvas.addEventListener("webglcontextrestored", () => { initWebGL2(); renderFxFrame(); });

function toggleLook(open = $("#look").inert) {
  if (open && state.view !== "video") setView("video");
  if (open && !$("#vfx").inert) toggleVfx(false);
  $("#look").inert = !open;
  $("#look").classList.toggle("open", open);
  $("#toggle-look").setAttribute("aria-expanded", open);
}
$("#toggle-look").onclick = () => toggleLook();
$("#close-look").onclick = () => toggleLook(false);

// ── Nightglass Afterstrike 3D WebGL2 VFX Overlay & Controls ──────────────────
let vfxOverlay = null;
function initVfxEngine() {
  if (vfxOverlay || !window.InkBladeVFX) return;
  const { AfterstrikeOverlay, VFX_CATALOG, VFX_PALETTES } = window.InkBladeVFX;
  vfxOverlay = new AfterstrikeOverlay(vfxCanvas, { preserveDrawingBuffer: false, enableAudio: true });
  $("#vfx-engine-lbl").textContent = vfxOverlay.ready
    ? `Nightglass Afterstrike · ${VFX_CATALOG.length} 套纯光效滤色叠加`
    : "WebGL2 不可用";
  const box = $("#vfx-catalog");
  box.replaceChildren(...VFX_CATALOG.map(item => {
    const btn = el("button", "vfx-chip");
    btn.type = "button";
    btn.dataset.attack = item.id;
    btn.title = `${item.en} (${item.set}) · ${item.desc}`;
    btn.setAttribute("aria-pressed", item.id === state.vfxAttack);
    const dot = el("span", "vfx-dot");
    dot.style.background = item.color;
    btn.append(dot, el("span", "", item.name), el("span", "vfx-set", item.set));
    btn.onclick = () => {
      state.vfxAttack = item.id;
      $$(".vfx-chip").forEach(b => b.setAttribute("aria-pressed", b.dataset.attack === item.id));
    };
    return btn;
  }));
  const palBox = $("#vfx-palettes");
  palBox.replaceChildren(...VFX_PALETTES.map(pal => {
    const btn = el("button", "vfx-pal-btn");
    btn.type = "button";
    btn.dataset.palette = pal.id;
    btn.title = pal.desc;
    const dot = el("span", "vfx-dot");
    dot.style.background = pal.color;
    btn.append(dot, el("span", "", pal.name));
    btn.onclick = () => {
      const cue = state.vfxCues.find(c => c.id === state.vfxSelected);
      if (!cue) return;
      cue.palette = pal.id;
      syncVfxOverlay();
    };
    return btn;
  }));
  syncVfxOverlay();
}
if (window.InkBladeVFX) initVfxEngine();
else window.addEventListener("inkblade-vfx-ready", initVfxEngine, { once: true });

function toggleVfx(open = $("#vfx").inert) {
  if (open && state.view !== "video") setView("video");
  if (open && !$("#look").inert) toggleLook(false);
  $("#vfx").inert = !open;
  $("#vfx").classList.toggle("open", open);
  $("#toggle-vfx").setAttribute("aria-expanded", open);
}
$("#toggle-vfx").onclick = () => toggleVfx();
$("#close-vfx").onclick = () => toggleVfx(false);

function syncVfxOverlay() {
  if (vfxOverlay && state.cut) {
    vfxOverlay.resize(state.cut.width, state.cut.height);
    state.vfxCues = vfxOverlay.setCues(state.vfxCues);
  }
  renderVfxUI();
  renderVfxFrame();
}

function renderVfxFrame() {
  if (!vfxOverlay || !vfxOverlay.ready || state.view !== "video" || !state.cut || !state.vfxCues.length) {
    vfxCanvas.hidden = true;
    vfxOverlay?.stopAllAudio();
    return;
  }
  vfxCanvas.hidden = false;
  vfxOverlay.renderAt(player.currentTime);
  vfxOverlay.syncAudio(player.currentTime, !player.paused, player.playbackRate || 1, player.muted);
}

function renderVfxUI() {
  const byId = window.InkBladeVFX?.VFX_BY_ID || {};
  const list = $("#vfx-cues");
  const layer = $("#vfx-layer");
  list.replaceChildren();
  layer.replaceChildren();
  $("#toggle-vfx").classList.toggle("active", state.vfxCues.length > 0);
  if (state.vfxSelected && !state.vfxCues.some(c => c.id === state.vfxSelected)) {
    state.vfxSelected = state.vfxCues[0]?.id || null;
  }
  if (!state.vfxCues.length) {
    list.append(el("span", "vfx-empty", "暂无招式特效 · 选一个招式后点右侧「在当前帧添加」，或点「墨刃双连招」"));
  } else {
    for (const cue of state.vfxCues) {
      const spec = byId[cue.attack] || { name: cue.attack, color: "#c084fc" };
      const pill = el("div", "vfx-cue-pill" + (cue.id === state.vfxSelected ? " selected" : ""));
      const dot = el("span", "vfx-dot");
      dot.style.background = spec.color;
      const lbl = el("span", "", `${timecode(cue.start_sec)} · ${spec.name} (${cue.speed.toFixed(1)}x)`);
      const del = el("button", "");
      del.type = "button";
      del.title = "移除此特效";
      del.append(icon("close"));
      del.onclick = e => {
        e.stopPropagation();
        state.vfxCues = state.vfxCues.filter(c => c.id !== cue.id);
        syncVfxOverlay();
      };
      pill.onclick = () => {
        state.vfxSelected = cue.id;
        if (state.cut) seek(Math.round((cue.start_sec + 0.35) * state.cut.fps));
        renderVfxUI();
      };
      pill.append(dot, lbl, del);
      list.append(pill);

      if (state.cut) {
        const mk = el("button", "vfx-marker");
        mk.type = "button";
        mk.style.left = clamp(cue.start_sec / state.cut.duration_sec * 100, 100) + "%";
        mk.style.background = spec.color;
        mk.style.color = spec.color;
        mk.title = `3D 特效：${spec.name} @ ${timecode(cue.start_sec)}`;
        mk.onclick = () => {
          state.vfxSelected = cue.id;
          toggleVfx(true);
          seek(Math.round((cue.start_sec + 0.35) * state.cut.fps));
          renderVfxUI();
        };
        layer.append(mk);
      }
    }
  }
  const active = state.vfxCues.find(c => c.id === state.vfxSelected);
  const ctrl = $("#vfx-controls");
  ctrl.hidden = !active;
  if (active) {
    const maxSec = state.cut ? Math.max(1, state.cut.duration_sec) : 15;
    const setRange = (key, outSel, text, maxOverride) => {
      const inp = ctrl.querySelector(`[data-vfx="${key}"]`);
      if (!inp) return;
      if (maxOverride !== undefined) inp.max = maxOverride;
      inp.value = active[key];
      const pct = ((Number(inp.value) - Number(inp.min)) / Math.max(1e-5, Number(inp.max) - Number(inp.min))) * 100;
      inp.style.setProperty("--level", clamp(pct, 100) + "%");
      $(outSel).textContent = text;
    };
    setRange("start_sec", "#vfx-out-start", active.start_sec.toFixed(2) + "s", maxSec.toFixed(2));
    setRange("speed", "#vfx-out-speed", active.speed.toFixed(2) + "x");
    setRange("scale", "#vfx-out-scale", active.scale.toFixed(2));
    setRange("offset_x", "#vfx-out-x", active.offset_x.toFixed(2));
    setRange("yaw_deg", "#vfx-out-yaw", `${Math.round(active.yaw_deg)}°`);
    setRange("opacity", "#vfx-out-op", Math.round(active.opacity * 100) + "%");
    $$(".vfx-pal-btn").forEach(b => b.setAttribute("aria-pressed", b.dataset.palette === active.palette));
    $("#vfx-cel-btn").setAttribute("aria-pressed", String(Boolean(active.cel_style)));
    $("#vfx-step-btn").textContent = active.step_fps <= 8 ? "7.5fps 一拍三" : active.step_fps <= 13 ? "12fps 一拍二" : "24fps 流畅光";
    $("#vfx-sound-btn").setAttribute("aria-pressed", String(active.sound !== false));
    $("#vfx-blend-btn").setAttribute("aria-pressed", String(active.blend !== "normal"));
    $("#vfx-blend-btn").textContent = active.blend === "normal" ? "实体叠层" : "纯光效滤色";
  }
  vfxBakeControls();
}

function vfxBakeControls() {
  const btn = $("#bake-vfx");
  btn.disabled = !state.cut || !state.vfxCues.length || state.bakingVfx || state.baking;
  btn.querySelector(".icon").replaceWith(icon(state.bakingVfx ? "spinner" : "export"));
  btn.querySelector("span").textContent = state.bakingVfx ? "烘焙中…" : "烘焙 3D 版";
  $$(".satsuei-btn").forEach(b => b.disabled = !state.cut || state.bakingVfx || state.baking);
}

$$(".satsuei-btn").forEach(btn => {
  btn.onclick = async () => {
    if (!state.cut || state.bakingVfx || state.baking) return;
    state.bakingVfx = true;
    vfxBakeControls();
    notify(`正在以「${btn.textContent.trim()}」原生追光烘焙新版本…`);
    const data = await request("/api/bake-satsuei", {
      source_cut_id: state.cut.cut_id,
      preset: btn.dataset.satsuei,
    });
    if (data) {
      await refresh(data.cut_id);
      setView("video");
      notify(`已烘焙原生追光版 · ${data.cut_id}`);
    }
    state.bakingVfx = false;
    vfxBakeControls();
  };
});

$("#vfx-add").onclick = () => {
  if (!state.cut) return;
  const start = Number(Math.max(0, player.currentTime - 0.15).toFixed(2));
  const cue = {
    id: `vfx-${Date.now()}`,
    attack: state.vfxAttack,
    palette: state.vfxAttack === "split-second" || state.vfxAttack === "paper-tempest" ? "warm_gold" : "cold_steel",
    cel_style: false,
    step_fps: 24,
    ink_edge: 0,
    opacity: 0.74,
    start_sec: start,
    speed: 1.95,
    scale: 0.78,
    yaw_deg: 0,
    offset_x: 0,
    offset_y: 0.15,
    intensity: 1.05,
    blend: "screen",
    sound: true,
    volume: 0.42,
  };
  state.vfxCues = [...state.vfxCues, cue];
  state.vfxSelected = cue.id;
  syncVfxOverlay();
  // Jump slightly into the strike so the user immediately sees the 3D WebGL2 effect!
  seek(Math.min(state.cut.total_frames - 1, Math.round((start + 0.45) * state.cut.fps)));
};

$("#vfx-combo").onclick = () => {
  if (!window.InkBladeVFX || !state.cut) return;
  const dur = state.cut.duration_sec;
  const ratio = dur < 5 ? 1 : dur / 3.6;
  state.vfxCues = window.InkBladeVFX.INKBLADE_COMBO_PRESET.map(c => ({
    ...c,
    start_sec: Number(Math.min(dur * 0.75, c.start_sec * (dur > 6 ? 1.8 : 1)).toFixed(2)),
  }));
  state.vfxSelected = state.vfxCues[0].id;
  syncVfxOverlay();
  seek(Math.min(state.cut.total_frames - 1, Math.round((state.vfxCues[0].start_sec + 0.65) * state.cut.fps)));
  notify("已套用《墨刃》双连招纯光效（冰青剑光 + 暖金斩芒）");
};

$("#vfx-clear").onclick = () => {
  state.vfxCues = [];
  state.vfxSelected = null;
  syncVfxOverlay();
};

$$("[data-vfx]").forEach(inp => {
  inp.oninput = () => {
    const cue = state.vfxCues.find(c => c.id === state.vfxSelected);
    if (!cue) return;
    cue[inp.dataset.vfx] = Number(inp.value);
    syncVfxOverlay();
  };
});

$("#vfx-cel-btn").onclick = () => {
  const cue = state.vfxCues.find(c => c.id === state.vfxSelected);
  if (!cue) return;
  cue.cel_style = cue.cel_style === false;
  syncVfxOverlay();
};

$("#vfx-step-btn").onclick = () => {
  const cue = state.vfxCues.find(c => c.id === state.vfxSelected);
  if (!cue) return;
  cue.step_fps = cue.step_fps <= 8 ? 12 : cue.step_fps <= 13 ? 30 : 7.5;
  syncVfxOverlay();
};

$("#vfx-sound-btn").onclick = () => {
  const cue = state.vfxCues.find(c => c.id === state.vfxSelected);
  if (!cue) return;
  cue.sound = cue.sound === false;
  syncVfxOverlay();
};

$("#vfx-blend-btn").onclick = () => {
  const cue = state.vfxCues.find(c => c.id === state.vfxSelected);
  if (!cue) return;
  cue.blend = cue.blend === "normal" ? "screen" : "normal";
  syncVfxOverlay();
};

$("#save-vfx").onclick = async () => {
  if (!state.cut) return;
  const btn = $("#save-vfx");
  btn.disabled = true;
  const data = await request("/api/vfx", { cut_id: state.cut.cut_id, cues: state.vfxCues });
  if (data) notify(`已保存 ${state.vfxCues.length} 条 3D 招式特效`);
  btn.disabled = false;
};

$("#bake-vfx").onclick = async () => {
  if (!state.cut || !state.vfxCues.length || state.bakingVfx) return;
  state.bakingVfx = true;
  vfxBakeControls();
  notify("正在通过 WebGL2 逐帧渲染 3D 特效并合成原声音效…");
  const data = await request("/api/bake-vfx", {
    source_cut_id: state.cut.cut_id,
    cues: state.vfxCues,
  });
  if (data) {
    state.vfxCues = [];
    state.vfxSelected = null;
    await refresh(data.cut_id);
    setView("video");
    notify(`已烘焙 3D 特效新版本 · ${data.cut_id}`);
  }
  state.bakingVfx = false;
  vfxBakeControls();
};

function applyLook(look) {
  fx = { preset: look.preset, ...PRESETS[look.preset] };
  $$(".sliders input").forEach(input => {
    const value = look[input.name] ?? fx[input.name];
    fx[input.name] = Number(value);
    input.value = value;
    input.style.setProperty("--level", value + "%");
    input.previousElementSibling.value = value + "%";
  });
  $$("[data-preset]").forEach(b => b.setAttribute("aria-pressed", b.dataset.preset === fx.preset));
  $("#toggle-look").classList.toggle("active", fx.preset !== "raw");
  renderFxFrame();
}
$$("[data-preset]").forEach(button => button.onclick = () => applyLook({ preset: button.dataset.preset }));
$$(".sliders input").forEach(input => input.oninput = () => applyLook({ ...fx, [input.name]: +input.value }));

$("#save-look").onclick = async () => {
  const button = $("#save-look");
  button.disabled = true;
  const data = await request("/api/look", { cut_id: state.cut.cut_id, ...fx });
  if (data) {
    state.look = data.look;
    notify("已保存调色参数");
  }
  button.disabled = false;
};

function bakeControls() {
  $$(".bake").forEach(button => {
    button.disabled = !state.cut || state.baking;
    button.classList.toggle("busy", state.baking);
    button.querySelector(".icon").replaceWith(icon(state.baking ? "spinner" : "export"));
    button.querySelector("span").textContent = state.baking ? "正在烘焙…" :
      button.id === "bake-top-btn" ? "烘焙新版本" : "烘焙为新版";
  });
}
async function bake() {
  state.baking = true;
  bakeControls();
  const { preset, halation, grain, shadow, vignette } = fx;
  const data = await request("/api/bake", {
    source_cut_id: state.cut.cut_id, preset, halation, grain, shadow, vignette
  });
  if (data) {
    await refresh(data.cut_id);
    setView("video");
    notify(`已烘焙新版本 · ${data.cut_id}`);
  }
  state.baking = false;
  bakeControls();
}
$$(".bake").forEach(button => button.onclick = bake);

// Director conversation. Parse only bold, inline code and line breaks.
function renderText(node, text) {
  const pattern = /\*\*([^*\n]+)\*\*|`([^`\n]+)`/g;
  const fragment = document.createDocumentFragment();
  let start = 0;
  for (const match of text.matchAll(pattern)) {
    fragment.append(text.slice(start, match.index), el(match[1] ? "strong" : "code", "", match[1] || match[2]));
    start = match.index + match[0].length;
  }
  fragment.append(text.slice(start));
  node.replaceChildren(fragment);
}

function followChat() { feed.scrollTop = feed.scrollHeight; }

function addMessage(role, text, ts) {
  $("#director").classList.add("started");
  const entry = el("article", "message " + role);
  const body = el("div", "reply");
  const tools = el("div", "tools");
  if (role === "assistant") {
    const line = el("div", "byline");
    const avatar = el("span", "avatar");
    avatar.append(icon("director"));
    line.append(avatar, el("strong", "", "dsh 导演"), el("small", "", ts));
    entry.append(line, tools);
  }
  renderText(body, text);
  entry.append(body);
  $("#conversation").append(entry);
  return { body, tools, text };
}

function addTool(entry, name, running) {
  const badge = el("code", running ? "tool running" : "tool");
  badge.dataset.tool = name;
  badge.append(icon(running ? "spinner" : "check"), name);
  entry.tools.append(badge);
}

let reply = null;
function restoreHistory(dsh) {
  $("#conversation").replaceChildren();
  $("#director").classList.toggle("started", dsh.history.length > 0);
  for (const item of dsh.history) {
    const entry = addMessage(item.role, item.text, item.ts);
    for (const tool of item.tools || []) addTool(entry, tool.tool, false);
  }
  reply = null;
  if (dsh.busy) beginReply("");
  followChat();
}

function beginReply(ts) {
  reply = addMessage("assistant", "", ts);
  reply.body.textContent = "正在执行导演指令…";
}

function finishTool(node, failed = false) {
  node.classList.remove("running");
  node.firstChild.replaceWith(icon(failed ? "close" : "check"));
}

function engineStatus() {
  const installed = state.dsh?.installed;
  const status = !state.dsh ? "正在连接" : !installed ? "待安装" :
    !state.connected ? "事件流连接中" : state.busy ? "执行中" : "已就绪";
  const available = installed && state.connected;
  document.body.dataset.engine = !available ? "offline" : state.busy ? "busy" : "ready";
  $("#plugin-btn").title = "dsh 引擎 · " + status;
  $("#engine-status").textContent = "dsh 0.3 · " + status;
  const disabled = !state.cut || !available || state.busy;
  $("#dsh-send").disabled = disabled || !command.value.trim();
  $$("[data-q]").forEach(b => b.disabled = disabled);
  command.placeholder = !state.dsh || available ? "给 dsh 导演下指令…" :
    installed ? "等待事件流重新连接…" : "请先在 dsh 引擎中安装插件";
}

async function sendCommand(prompt) {
  if (!prompt || state.busy || !state.connected || !state.dsh.installed) return;
  state.busy = true;
  engineStatus();
  const data = await request("/api/dsh/run", { prompt, cut_id: state.cut.cut_id });
  if (!data) state.busy = false;
  else if (command.value.trim() === prompt) command.value = "";
  engineStatus();
}
command.oninput = engineStatus;
$("#command").onsubmit = event => {
  event.preventDefault();
  if (!$("#dsh-send").disabled) sendCommand(command.value.trim());
};
command.onkeydown = event => {
  if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
    event.preventDefault();
    $("#command").requestSubmit();
  }
};
$$("[data-q]").forEach(button => button.onclick = () => sendCommand(button.dataset.q));

function handleEvent(msg) {
  if (msg.type === "cuts_updated") {
    if (!state.baking) refresh(msg.cut_id);
    return;
  }
  const follow = feed.scrollHeight - feed.scrollTop - feed.clientHeight < 60;
  if (msg.type === "dsh_start") {
    state.busy = true;
    addMessage("user", msg.prompt, msg.ts);
    beginReply(msg.ts);
    engineStatus();
    followChat();
    return;
  }
  if (!reply) beginReply(msg.ts);
  switch (msg.type) {
    case "dsh_tool":
      addTool(reply, msg.tool, true);
      break;
    case "dsh_tool_done": {
      const match = [...reply.tools.children].find(node => node.classList.contains("running") && node.dataset.tool === msg.tool);
      if (match) finishTool(match);
      break;
    }
    case "dsh_delta":
      reply.text += msg.delta;
      renderText(reply.body, reply.text);
      break;
    case "dsh_done":
    case "dsh_error": {
      const failed = msg.type === "dsh_error";
      for (const node of reply.tools.querySelectorAll(".running")) finishTool(node, failed);
      renderText(reply.body, failed ? "执行失败 · " + msg.message : msg.text);
      reply = null;
      state.busy = false;
      engineStatus();
      if (!failed) refresh();
      break;
    }
  }
  if (follow) followChat();
}

// Plugin setup
function renderPlugin(dsh) {
  $("#model").textContent = dsh.model;
  $("#plugin-name").textContent = `${dsh.plugin_name} v${dsh.plugin_version}`;
  $("#tools-label").textContent = `Cordis 工具 (${dsh.tools.length})`;
  $("#tools").replaceChildren(...dsh.tools.map(name => {
    const li = el("li");
    li.append(icon("tool"), el("code", "", name));
    return li;
  }));
  const root = "'" + dsh.plugin_root.replaceAll("'", "'\\''") + "'";
  $("#install").textContent = `bash ${root}/scripts/install_dsh_plugin.sh`;
  $("#start").textContent = `python3 ${root}/studio/server.py`;
}
$("#plugin-btn").onclick = () => {
  sheet.showModal();
  refresh();
};
$("#close-sheet").onclick = () => sheet.close();
sheet.onclick = event => {
  if (event.clientX < sheet.getBoundingClientRect().left) sheet.close();
};
$$(".copy").forEach(button => {
  button.onclick = async () => {
    const text = button.previousElementSibling.textContent;
    const label = button.querySelector("span");
    try {
      await navigator.clipboard.writeText(text);
      label.textContent = "已复制";
      button.firstChild.replaceWith(icon("check"));
    } catch {
      label.textContent = "请手动复制";
    }
    setTimeout(() => {
      label.textContent = "复制";
      button.firstChild.replaceWith(icon("copy"));
    }, 1800);
  };
});

// State refreshes must not rewind the active take when a tool finishes.
function setCutAvailable(available) {
  picker.disabled = !available;
  $("#save-look").disabled = !available;
  $("#note-input").disabled = !available;
  mic.disabled = !available || !Speech;
  track.tabIndex = available ? 0 : -1;
  $$("[data-view='contact'], .playback button, #focus-note, #toggle-look, #toggle-vfx, #save-vfx, #vfx-add, #vfx-combo, #vfx-clear").forEach(b => b.disabled = !available);
}

function loadCut(cut) {
  player.pause();
  stopSpeech();
  vfxOverlay?.stopAllAudio();
  state.cut = cut;
  lastFrame = -1;
  picker.value = cut.cut_id;
  $("#current-cut").textContent = version(cut);
  $("#context").textContent = `已载入《墨刃》${version(cut).split(" ")[0]}，共 ${cut.timeline_map.length} 个镜头，${cut.duration_sec} 秒。`;
  $("#stage-message").hidden = true;
  viewport.hidden = state.view !== "video";
  fxCanvas.hidden = true;
  fxCanvas.width = cut.width;
  fxCanvas.height = cut.height;
  vfxCanvas.width = cut.width;
  vfxCanvas.height = cut.height;
  vfxOverlay?.resize(cut.width, cut.height);
  player.poster = `/cuts/${cut.cut_id}_poster.jpg`;
  player.src = "/" + cut.video_file;
  contact.src = "/" + cut.contact_sheet;
  if (state.view === "contact") zoom(false);
  buildTimeline(cut);
  const matches = !state.look.cut_id || state.look.cut_id === cut.cut_id;
  applyLook(matches ? state.look : { preset: "raw" });
  const vfxMatches = state.serverVfx && (!state.serverVfx.cut_id || state.serverVfx.cut_id === cut.cut_id);
  state.vfxCues = vfxMatches ? structuredClone(state.serverVfx.cues || []) : [];
  syncVfxOverlay();
  updateReadout();
  renderNotes();
  renderQA(cut, state.physics, state.aspect);
  noteControls();
  engineStatus();
}
picker.onchange = () => loadCut(state.cuts.find(cut => cut.cut_id === picker.value));

let refreshId = 0;
async function refresh(preferred, history = false) {
  const id = ++refreshId;
  const data = await request("/api/state");
  if (id !== refreshId) return;
  if (!data) {
    if (!state.cut) $("#stage-message").textContent = "无法载入项目，请检查本地服务并刷新。";
    return;
  }
  const first = !state.dsh;
  const lookChanged = state.look?.saved_at !== data.look.saved_at;
  const vfxChanged = state.serverVfx?.saved_at !== data.vfx?.saved_at;
  state.cuts = data.cuts;
  state.notes = data.notes;
  state.aspect = data.aspect_ratio;
  state.physics = data.physics_qa;
  state.look = data.look;
  state.serverVfx = data.vfx || { cues: [] };
  state.dsh = data.dsh;
  if (first || history) {
    state.busy = data.dsh.busy;
    restoreHistory(data.dsh);
  }
  renderPlugin(data.dsh);
  $("#aspect").textContent = state.aspect;
  picker.replaceChildren(...state.cuts.map(cut => new Option(version(cut), cut.cut_id)));
  const target = state.cuts.find(cut => cut.cut_id === (preferred || state.cut?.cut_id)) || state.cuts.at(-1);
  setCutAvailable(!!target);
  if (!target) {
    player.pause();
    stopSpeech();
    state.cut = null;
    setView(state.view === "ref" ? "ref" : "video");
    toggleLook(false);
    $("#shot-blocks").replaceChildren();
    $("#ruler").replaceChildren();
    $("#current-cut").textContent = "";
    $("#stage-message").textContent = "项目中还没有成片";
    $("#context").textContent = "等待载入成片";
    renderNotes();
  } else if (target.cut_id !== state.cut?.cut_id || preferred) {
    loadCut(target);
  } else {
    picker.value = target.cut_id;
    state.cut = target;
    if (lookChanged && (!state.look.cut_id || state.look.cut_id === target.cut_id)) applyLook(state.look);
    if (vfxChanged && (!state.serverVfx.cut_id || state.serverVfx.cut_id === target.cut_id)) {
      state.vfxCues = structuredClone(state.serverVfx.cues || []);
      syncVfxOverlay();
    }
    renderNotes();
    renderQA(target, state.physics, state.aspect);
  }
  noteControls();
  bakeControls();
  engineStatus();
}

document.addEventListener("keydown", event => {
  if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
  if (sheet.open) return; // Modal dialog handles Escape and focus restoration.
  if (event.key === "Escape") {
    if (!$("#look").inert) toggleLook(false);
    if (!$("#vfx").inert) toggleVfx(false);
    if (event.target.matches("input,textarea")) event.target.blur();
    return;
  }
  if (!state.cut || event.target.matches("input,textarea,select,[contenteditable]")) return;
  switch (event.key.toLowerCase()) {
    case " ": if (!event.repeat) togglePlayback(); break;
    case "arrowleft": seek(currentFrame() - 1); break;
    case "arrowright": seek(currentFrame() + 1); break;
    case "c": focusNote(); break;
    case "l": if (!event.repeat) toggleLook(); break;
    case "v": if (!event.repeat) toggleVfx(); break;
    default: return;
  }
  event.preventDefault();
});

initWebGL2();
setCutAvailable(false);
noteControls();
engineStatus();
refresh();
const stream = new EventSource("/api/dsh/stream");
let disconnected = false;
stream.onopen = () => {
  state.connected = true;
  if (disconnected) refresh(undefined, true);
  disconnected = false;
  engineStatus();
};
stream.onerror = () => {
  state.connected = false;
  disconnected = true;
  engineStatus();
};
stream.onmessage = event => handleEvent(JSON.parse(event.data));
