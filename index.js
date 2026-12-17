/**
 * dsh-plugin-anime-director (v1.0.0)
 * Native DeepSeek Harness (dsh 0.3) Cordis Plugin for InkBlade Studio
 *
 * Exposes 7 native director tools inside dsh:
 *   1. director_project_status — inspect active film, cuts, loudness, Physics3 anti-clipping QA & review count
 *   2. director_read_notes     — read timecode-pinned notes & director verdicts mapped to exact take & frame
 *   3. director_add_note       — pin a timestamped review note onto a cut
 *   4. director_set_look       — configure & persist cpp-3d-styles optical Look preset + 4 sliders
 *   5. director_trim_take      — surgically adjust in/out/trim_head frames of a single take (preserving others!)
 *   6. director_compile_cut    — deterministically compile a cut via render_cut.py & regenerate Contact Sheet
 *   7. director_bake_look_cut  — bake a cpp-3d-styles Look preset into a new versioned Cut (cut_04, cut_05...)
 */

import fs from "node:fs";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

import { fileURLToPath } from "node:url";

const execFileAsync = promisify(execFile);
const __PLUGIN_DIR = path.dirname(fileURLToPath(import.meta.url));

export const name = "anime-director-studio";
export const inject = ["tools"];

function resolveConfig(raw = {}) {
  const defaultProject =
    process.env.DIRECTOR_PROJECT_DIR ||
    path.resolve(__PLUGIN_DIR, "..", "antigravity-anime-director");
  return {
    projectDir:
      typeof raw.projectDir === "string" && raw.projectDir.trim()
        ? raw.projectDir.trim()
        : defaultProject,
    studioUrl:
      typeof raw.studioUrl === "string" && raw.studioUrl.trim()
        ? raw.studioUrl.trim()
        : "http://127.0.0.1:8095",
    pythonBin:
      typeof raw.pythonBin === "string" && raw.pythonBin.trim()
        ? raw.pythonBin.trim()
        : "python3",
  };
}

function readJsonSafe(filePath, fallback) {
  try {
    if (fs.existsSync(filePath)) {
      return JSON.parse(fs.readFileSync(filePath, "utf8"));
    }
  } catch {
    // ignore corrupt/empty json
  }
  return fallback;
}

function writeJson(filePath, data) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf8");
}

function listCutMetas(projectDir) {
  const cutsDir = path.join(projectDir, "cuts");
  if (!fs.existsSync(cutsDir)) return [];
  return fs
    .readdirSync(cutsDir)
    .filter((f) => f.endsWith("_meta.json"))
    .sort()
    .map((f) => readJsonSafe(path.join(cutsDir, f), null))
    .filter(Boolean);
}

function mapTimecodeToTake(cutMeta, tSec) {
  const fps = Number(cutMeta?.fps || 30);
  const frameNum = Math.max(0, Math.round(tSec * fps));
  for (const seg of cutMeta?.timeline_map || []) {
    if (tSec >= seg.cut_start_sec && tSec <= seg.cut_end_sec + 0.05) {
      const localF = Math.max(0, frameNum - seg.cut_start_frame);
      return {
        take_id: seg.take_id,
        label: seg.label,
        source: seg.source,
        take_frame: seg.source_in_frame + localF,
        cut_frame: frameNum,
      };
    }
  }
  return {
    take_id: "unknown",
    label: "out-of-range",
    source: "",
    take_frame: 0,
    cut_frame: frameNum,
  };
}

function buildDirectorPrompt(cfg) {
  return [
    "## InkBlade Studio · AI Anime Director Protocol (dsh-plugin-anime-director v1.0)",
    `- Active Film Project Dir: \`${cfg.projectDir}\` · Live Review Studio: \`${cfg.studioUrl}\`.`,
    "- **Golden Rule (DIRECTOR.md)**: NEVER delete, regenerate, or alter any take that the director did NOT flag with a timecode comment or explicit instruction. Always prefer minimal surgical edits on the exact flagged take.",
    "- **Workflow**: Start by calling `director_project_status` or `director_read_notes` to read real cuts, Physics3 anti-clipping QA metrics, and timestamped director comments before proposing or making edits.",
    "- **Optical Look & Baking**: You can preview/save `petergpt/cpp-3d-styles` presets (`raw`, `finish35`, `ukiyo305`, `ink81`, `ember48`) via `director_set_look`, or bake a brand-new versioned Cut (`cut_04`, `cut_05`, ...) via `director_bake_look_cut`.",
    "- **Honesty Rule**: Always distinguish what was verified programmatically (frame counts, contact sheet, loudness dB, Physics3 foot-pin 0.0px / alpha overlap %) from subjective human taste (audio feel, dramatic pacing) left for the director.",
    "- Reply concisely in Chinese, stating what you checked, what you changed, and which Cut is ready in InkBlade Studio.",
  ].join("\n");
}

function jsonRender(_args, value) {
  return [{ type: "text", text: JSON.stringify(value, null, 2) }];
}

export async function apply(ctx, rawConfig) {
  const cfg = resolveConfig(rawConfig);

  ctx.inject(["systemPrompt"], (inner) => {
    const retired = "The Anime Director Studio plugin instructions are no longer active.";
    inner.systemPrompt.section({
      name: "plugin:anime-director-studio",
      order: inner.systemPrompt.getSectionOrder("MCP_SERVERS") + 1,
      interpolate: false,
      text: () => buildDirectorPrompt(cfg),
      replacement: retired,
      retirement: retired,
    });
  });

  const tools = [
    {
      name: "director_project_status",
      description:
        "Inspect the active anime film project: all compiled cuts, durations, audio loudness, Physics3 anti-clipping QA telemetry, current optical Look preset, and pending review note count.",
      parameters: { type: "object", properties: {}, additionalProperties: false },
      output: {
        schema: { type: "object", additionalProperties: true },
        render: jsonRender,
      },
      async execute() {
        const editList = readJsonSafe(path.join(cfg.projectDir, "edit_list.json"), { cuts: [] });
        const notes = readJsonSafe(path.join(cfg.projectDir, "review_notes.json"), { comments: [], verdicts: {} });
        const look = readJsonSafe(path.join(cfg.projectDir, "look_preset.json"), { preset: "raw" });
        const physicsQa = readJsonSafe(path.join(cfg.projectDir, "cuts", "cut_02_physics_qa.json"), {});
        const metas = listCutMetas(cfg.projectDir);
        return {
          ok: true,
          project: editList.project || "INKBLADE · 墨刃",
          aspect_ratio: editList.aspect_ratio || "21:9",
          studio_url: cfg.studioUrl,
          cuts: metas.map((m) => ({
            cut_id: m.cut_id,
            title: m.title,
            duration_sec: m.duration_sec,
            total_frames: m.total_frames,
            max_volume: m.max_volume,
            takes_count: (m.timeline_map || []).length,
            verdict: (notes.verdicts || {})[m.cut_id] || "unreviewed",
          })),
          pending_notes_count: (notes.comments || []).length,
          active_look: look,
          physics3_qa: physicsQa,
        };
      },
    },
    {
      name: "director_read_notes",
      description:
        "Read all director timecode comments and verdicts from review_notes.json (mapped to exact take_id and source frame).",
      parameters: {
        type: "object",
        properties: {
          cut_id: { type: "string", description: "Optional cut_id filter (e.g. cut_03)" },
        },
        additionalProperties: false,
      },
      output: { schema: { type: "object", additionalProperties: true }, render: jsonRender },
      async execute(args = {}) {
        const notes = readJsonSafe(path.join(cfg.projectDir, "review_notes.json"), { comments: [], verdicts: {} });
        const comments = args.cut_id
          ? (notes.comments || []).filter((c) => c.cut_id === args.cut_id)
          : notes.comments || [];
        return { ok: true, count: comments.length, verdicts: notes.verdicts || {}, comments };
      },
    },
    {
      name: "director_add_note",
      description: "Pin a timestamped review note onto a specific cut and automatically map it to the underlying take and frame.",
      parameters: {
        type: "object",
        properties: {
          cut_id: { type: "string", description: "Target cut_id (e.g. cut_03)" },
          timecode_sec: { type: "number", minimum: 0, description: "Timecode in seconds" },
          note: { type: "string", minLength: 1, description: "Director note text" },
        },
        required: ["cut_id", "timecode_sec", "note"],
        additionalProperties: false,
      },
      output: { schema: { type: "object", additionalProperties: true }, render: jsonRender },
      async execute(args) {
        const notesPath = path.join(cfg.projectDir, "review_notes.json");
        const notes = readJsonSafe(notesPath, { comments: [], verdicts: {} });
        const meta = listCutMetas(cfg.projectDir).find((m) => m.cut_id === args.cut_id) || {};
        const mapped = mapTimecodeToTake(meta, Number(args.timecode_sec || 0));
        const entry = {
          id: `c-${Date.now()}`,
          cut_id: args.cut_id,
          timecode_sec: Number(Number(args.timecode_sec || 0).toFixed(2)),
          cut_frame: mapped.cut_frame,
          mapped_take: mapped.take_id,
          mapped_take_frame: mapped.take_frame,
          mapped_label: mapped.label,
          note: String(args.note).trim(),
          created_at: new Date().toISOString().replace("T", " ").slice(0, 19),
        };
        notes.comments = notes.comments || [];
        notes.comments.push(entry);
        writeJson(notesPath, notes);
        return { ok: true, entry, total_comments: notes.comments.length };
      },
    },
    {
      name: "director_set_look",
      description:
        "Save a cpp-3d-styles optical Look preset (raw, finish35, ukiyo305, ink81, ember48) and slider values into look_preset.json.",
      parameters: {
        type: "object",
        properties: {
          preset: { type: "string", enum: ["raw", "finish35", "ukiyo305", "ink81", "ember48"] },
          halation: { type: "integer", minimum: 0, maximum: 100 },
          grain: { type: "integer", minimum: 0, maximum: 100 },
          shadow: { type: "integer", minimum: 0, maximum: 100 },
          vignette: { type: "integer", minimum: 0, maximum: 100 },
        },
        required: ["preset"],
        additionalProperties: false,
      },
      output: { schema: { type: "object", additionalProperties: true }, render: jsonRender },
      async execute(args) {
        const defaults = {
          raw: { mode: 0, halation: 0, grain: 0, shadow: 0, vignette: 0 },
          finish35: { mode: 1, halation: 65, grain: 28, shadow: 25, vignette: 38 },
          ukiyo305: { mode: 2, halation: 25, grain: 52, shadow: 30, vignette: 34 },
          ink81: { mode: 3, halation: 42, grain: 45, shadow: 55, vignette: 48 },
          ember48: { mode: 4, halation: 85, grain: 22, shadow: 62, vignette: 52 },
        };
        const base = defaults[args.preset] || defaults.finish35;
        const look = {
          preset: args.preset,
          mode: base.mode,
          halation: args.halation ?? base.halation,
          grain: args.grain ?? base.grain,
          shadow: args.shadow ?? base.shadow,
          vignette: args.vignette ?? base.vignette,
          saved_at: new Date().toISOString().replace("T", " ").slice(0, 19),
        };
        writeJson(path.join(cfg.projectDir, "look_preset.json"), look);
        return { ok: true, look };
      },
    },
    {
      name: "director_trim_take",
      description:
        "Surgically adjust in_frame, out_frame, or trim_head_frames of ONE specific take inside a cut in edit_list.json without touching any other take.",
      parameters: {
        type: "object",
        properties: {
          cut_id: { type: "string" },
          take_id: { type: "string" },
          in_frame: { type: "integer", minimum: 0 },
          out_frame: { type: "integer", minimum: 1 },
          trim_head_frames: { type: "integer", minimum: 0 },
          note: { type: "string", description: "Short changes_note explaining the trim" },
        },
        required: ["cut_id", "take_id"],
        additionalProperties: false,
      },
      output: { schema: { type: "object", additionalProperties: true }, render: jsonRender },
      async execute(args) {
        const editPath = path.join(cfg.projectDir, "edit_list.json");
        const data = readJsonSafe(editPath, { cuts: [] });
        const cut = (data.cuts || []).find((c) => c.cut_id === args.cut_id);
        if (!cut) return { ok: false, error: `Cut not found: ${args.cut_id}` };
        const tk = (cut.takes || []).find((t) => t.take_id === args.take_id);
        if (!tk) return { ok: false, error: `Take not found in ${args.cut_id}: ${args.take_id}` };
        if (args.in_frame !== undefined) tk.in_frame = args.in_frame;
        if (args.out_frame !== undefined) tk.out_frame = args.out_frame;
        if (args.trim_head_frames !== undefined) tk.trim_head_frames = args.trim_head_frames;
        if (args.note) cut.changes_note = args.note;
        writeJson(editPath, data);
        return { ok: true, cut_id: args.cut_id, updated_take: tk };
      },
    },
    {
      name: "director_compile_cut",
      description:
        "Compile a cut from edit_list.json via render_cut.py, regenerating its MP4, 4x3 Contact Sheet, poster frame, and loudness metadata.",
      parameters: {
        type: "object",
        properties: {
          cut_id: { type: "string", description: "Cut ID to compile (e.g. cut_03)" },
        },
        required: ["cut_id"],
        additionalProperties: false,
      },
      output: { schema: { type: "object", additionalProperties: true }, render: jsonRender },
      async execute(args) {
        const script = path.join(cfg.projectDir, "render_cut.py");
        const { stdout } = await execFileAsync(cfg.pythonBin, [script, args.cut_id], {
          cwd: cfg.projectDir,
          timeout: 120000,
        });
        const meta = JSON.parse(stdout.trim());
        return { ok: true, meta };
      },
    },
    {
      name: "director_bake_look_cut",
      description:
        "Bake an optical cpp-3d-styles Look preset (finish35 / ukiyo305 / ink81 / ember48) onto a source cut and publish a brand-new versioned Cut (e.g. cut_04) live to InkBlade Studio.",
      parameters: {
        type: "object",
        properties: {
          source_cut_id: { type: "string", description: "Source cut to grade (default: latest cut, e.g. cut_03)" },
          preset: { type: "string", enum: ["finish35", "ukiyo305", "ink81", "ember48"] },
          halation: { type: "integer", minimum: 0, maximum: 100 },
          grain: { type: "integer", minimum: 0, maximum: 100 },
          shadow: { type: "integer", minimum: 0, maximum: 100 },
          vignette: { type: "integer", minimum: 0, maximum: 100 },
          title: { type: "string", description: "Optional human-friendly title for the new cut" },
        },
        required: ["preset"],
        additionalProperties: false,
      },
      output: { schema: { type: "object", additionalProperties: true }, render: jsonRender },
      async execute(args) {
        const res = await fetch(`${cfg.studioUrl.replace(/\/$/, "")}/api/bake`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(args),
          signal: AbortSignal.timeout(120000),
        });
        const data = await res.json();
        return data;
      },
    },
  ];

  for (const tool of tools) {
    ctx.tools.register(tool);
  }
}
