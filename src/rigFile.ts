import { Path2D, type CanvasRenderingContext2D } from "@napi-rs/canvas";

/**
 * Rig files (spec 040): a vector character described as data, drawn by the
 * core `rig` primitive. A rig file holds the character in its rest pose:
 * colours (a creative hex and a palette role each), bones (pivots with an
 * optional parent, shared control, rest angle, sway and breathing stretch) and
 * parts (SVG path data on a bone, with draw order, fill, outline width, an
 * optional outline group and an optional eyes/mouth slot). animspec supplies
 * the motion every character shares. Nothing in a rig runs: it is data, read
 * by `sanitizeRig`, which caps and skips but never throws.
 */

export const RIG_FORMAT = 1;
export const RIG_MAX_BONES = 32;
export const RIG_MAX_PARTS = 256;
export const RIG_MAX_PATH = 4000;
export const RIG_MAX_PATH_TOTAL = 32000;
export const RIG_MAX_COLOURS = 16;
/** Largest rig file a host should accept, in bytes (checked by the CLI). */
export const RIG_MAX_BYTES = 65536;
export const RIG_MIN_BOX = 16;
export const RIG_MAX_BOX = 4096;
export const RIG_MAX_LINE = 32;
export const RIG_DEFAULT_LINE = 4;

/** The shared controls a bone may take; any rig maps the ones it has. */
export const RIG_CONTROLS = ["armR", "foreR", "handR", "armL", "foreL", "handL", "head", "lean", "legR", "legL"] as const;
export type RigControl = (typeof RIG_CONTROLS)[number];

/** Palette roles a rig colour may name besides a spec's own role names. */
export const RIG_BUILTIN_ROLES = ["bg", "fg", "accent", "fg2"] as const;

export const RIG_SLOTS = { eyes: ["open", "closed"], mouth: ["closed", "open", "wide"] } as const;
export type RigSlot = keyof typeof RIG_SLOTS;

export interface RigColour { hex: string; role: string }
export interface RigSway { deg: number; period: number; phase: number }
export interface RigBone {
  name: string;
  parent?: string;
  pivot: [number, number];
  control?: RigControl;
  rest: number;
  sway?: RigSway;
  stretch: boolean;
}
export interface RigPart {
  bone: string;
  d: string;
  z: number;
  fill?: string;
  line: number;
  group?: string;
  slot?: RigSlot;
  state?: string;
}
export interface RigFile {
  format: 1;
  box: [number, number];
  ink: string;
  line: number;
  colours: Record<string, RigColour>;
  bones: RigBone[];
  parts: RigPart[];
}

// The same pattern as a spec's role names and asset ids (registry ROLE_NAME),
// kept here so this module does not import the registry.
const NAME = /^[a-z][a-z0-9-]{0,15}$/;
// Bone names and groups may use camelCase, as models tend to write them.
const BONE_NAME = /^[A-Za-z][A-Za-z0-9_-]{0,31}$/;
const HEX = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

// ---- SVG path data -----------------------------------------------------------

const ARGS: Record<string, number> = { m: 2, l: 2, t: 2, h: 1, v: 1, c: 6, s: 4, q: 4, a: 7, z: 0 };

/**
 * True when `d` is well-formed SVG path data: it starts with a move, every
 * command has whole groups of arguments, numbers follow the SVG grammar and
 * arc flags are 0 or 1. A single linear scan, so cost is bounded by length.
 */
export function checkPathData(d: string): boolean {
  if (typeof d !== "string") return false;
  const n = d.length;
  let i = 0;
  const skip = () => { while (i < n) { const c = d.charCodeAt(i); if (c === 32 || c === 9 || c === 10 || c === 13 || c === 12 || c === 44) i++; else break; } };
  const digits = () => { const s = i; while (i < n && d.charCodeAt(i) >= 48 && d.charCodeAt(i) <= 57) i++; return i - s; };
  const number = (): boolean => {
    const start = i;
    if (d[i] === "+" || d[i] === "-") i++;
    const whole = digits();
    let frac = 0;
    if (d[i] === ".") { i++; frac = digits(); }
    if (whole === 0 && frac === 0) { i = start; return false; }
    if (d[i] === "e" || d[i] === "E") {
      const save = i;
      i++;
      if (d[i] === "+" || d[i] === "-") i++;
      if (digits() === 0) i = save;
    }
    return true;
  };
  const flag = (): boolean => { if (d[i] === "0" || d[i] === "1") { i++; return true; } return false; };
  const isNumberStart = () => { const c = d[i]; return c !== undefined && (c === "+" || c === "-" || c === "." || (c >= "0" && c <= "9")); };

  skip();
  if (i >= n || (d[i] !== "M" && d[i] !== "m")) return false;
  while (i < n) {
    const cmd = d[i];
    const argc = ARGS[cmd.toLowerCase()];
    if (argc === undefined) return false;
    i++;
    skip();
    if (argc === 0) continue;
    let groups = 0;
    while (i < n && isNumberStart()) {
      for (let k = 0; k < argc; k++) {
        if (k > 0) skip();
        const ok = (cmd === "a" || cmd === "A") && (k === 3 || k === 4) ? flag() : number();
        if (!ok) return false;
      }
      groups++;
      skip();
    }
    if (groups === 0) return false;
  }
  return true;
}

// ---- sanitising ----------------------------------------------------------------

const SANITISED = new WeakMap<object, { rig: RigFile | null; problems: string[] }>();

/**
 * Read a rig file (format 1). Never throws: entries that cannot be used are
 * skipped, numbers are clamped to their bounds, entries past a cap are
 * ignored, and every one of these is named in `problems`. A result is
 * memoised by the input object, so a host may pass the same object each frame.
 */
export function sanitizeRig(raw: unknown): { rig: RigFile | null; problems: string[] } {
  if (isObj(raw)) {
    const hit = SANITISED.get(raw);
    if (hit) return hit;
    const out = readRig(raw);
    SANITISED.set(raw, out);
    if (out.rig) SANITISED.set(out.rig, { rig: out.rig, problems: [] });
    return out;
  }
  return { rig: null, problems: ["rig: not an object"] };
}

function readRig(r: Record<string, unknown>): { rig: RigFile | null; problems: string[] } {
  const problems: string[] = [];
  if (r.format !== RIG_FORMAT) return { rig: null, problems: [`rig: format must be ${RIG_FORMAT}`] };

  let box: [number, number] = [600, 800];
  if (Array.isArray(r.box) && r.box.length === 2 && isNum(r.box[0]) && isNum(r.box[1])) {
    const w = clamp(r.box[0], RIG_MIN_BOX, RIG_MAX_BOX), h = clamp(r.box[1], RIG_MIN_BOX, RIG_MAX_BOX);
    if (w !== r.box[0] || h !== r.box[1]) problems.push(`rig: box clamped to ${RIG_MIN_BOX}..${RIG_MAX_BOX}`);
    box = [w, h];
  } else problems.push("rig: box missing or malformed; 600 x 800 used");
  const margin = Math.max(box[0], box[1]) * 0.5;

  // Colours.
  const colours: Record<string, RigColour> = {};
  if (isObj(r.colours)) {
    let kept = 0;
    for (const name of Object.keys(r.colours)) {
      const c = r.colours[name];
      if (!NAME.test(name) && !BONE_NAME.test(name)) problems.push(`rig: colour ${JSON.stringify(name).slice(0, 40)} skipped (invalid name)`);
      else if (!isObj(c) || typeof c.hex !== "string" || !HEX.test(c.hex)) problems.push(`rig: colour ${name} skipped (hex must be #rgb or #rrggbb)`);
      else if (typeof c.role !== "string" || !((RIG_BUILTIN_ROLES as readonly string[]).includes(c.role) || NAME.test(c.role))) problems.push(`rig: colour ${name} skipped (role must be bg, fg, accent, fg2 or a role name)`);
      else if (kept >= RIG_MAX_COLOURS) { problems.push(`rig: colours past ${RIG_MAX_COLOURS} ignored`); break; }
      else { colours[name] = { hex: c.hex, role: c.role }; kept++; }
    }
  } else if (r.colours !== undefined) problems.push("rig: colours is not an object");

  const colourName = (v: unknown, what: string): string | undefined => {
    if (v === undefined) return undefined;
    if (typeof v === "string" && v in colours) return v;
    problems.push(`rig: ${what} names an unknown colour; the foreground is used`);
    return "";
  };
  const ink = colourName(r.ink, "ink") ?? "";
  let line = RIG_DEFAULT_LINE;
  if (r.line !== undefined) {
    if (isNum(r.line)) line = clamp(r.line, 0, RIG_MAX_LINE);
    else problems.push("rig: line is not a number");
  }

  // Bones: parents must come first; a skipped bone takes its descendants with it.
  const bones: RigBone[] = [];
  const known = new Set<string>();
  const controlsUsed = new Set<string>();
  const rawBones = Array.isArray(r.bones) ? r.bones : [];
  if (!Array.isArray(r.bones)) problems.push("rig: bones missing");
  for (let i = 0; i < rawBones.length; i++) {
    const b = rawBones[i];
    if (bones.length >= RIG_MAX_BONES) { problems.push(`rig: bones past ${RIG_MAX_BONES} ignored`); break; }
    const label = isObj(b) && typeof b.name === "string" ? b.name.slice(0, 32) : `#${i}`;
    if (!isObj(b) || typeof b.name !== "string" || !BONE_NAME.test(b.name)) { problems.push(`rig: bone ${label} skipped (invalid name)`); continue; }
    if (known.has(b.name)) { problems.push(`rig: bone ${label} skipped (duplicate name)`); continue; }
    if (b.parent !== undefined && b.parent !== null && (typeof b.parent !== "string" || !known.has(b.parent))) { problems.push(`rig: bone ${label} skipped (parent missing or listed later)`); continue; }
    if (!Array.isArray(b.pivot) || b.pivot.length !== 2 || !isNum(b.pivot[0]) || !isNum(b.pivot[1])) { problems.push(`rig: bone ${label} skipped (pivot must be [x, y])`); continue; }
    const pivot: [number, number] = [clamp(b.pivot[0], -margin, box[0] + margin), clamp(b.pivot[1], -margin, box[1] + margin)];
    const bone: RigBone = { name: b.name, pivot, rest: 0, stretch: b.stretch === true };
    if (typeof b.parent === "string") bone.parent = b.parent;
    if (b.control !== undefined) {
      if (typeof b.control !== "string" || !(RIG_CONTROLS as readonly string[]).includes(b.control)) problems.push(`rig: bone ${label} control ignored (unknown control)`);
      else if (controlsUsed.has(b.control)) problems.push(`rig: bone ${label} control ${b.control} ignored (already used)`);
      else { bone.control = b.control as RigControl; controlsUsed.add(b.control); }
    }
    if (b.rest !== undefined) {
      if (isNum(b.rest)) bone.rest = clamp(b.rest, -180, 180);
      else problems.push(`rig: bone ${label} rest ignored (not a number)`);
    }
    if (b.sway !== undefined) {
      const s = b.sway;
      if (isObj(s) && isNum(s.deg)) {
        bone.sway = {
          deg: clamp(s.deg, 0, 45),
          period: isNum(s.period) ? clamp(s.period, 0.5, 10) : 3,
          phase: isNum(s.phase) ? clamp(s.phase, -100, 100) : 0,
        };
      } else problems.push(`rig: bone ${label} sway ignored (needs deg)`);
    }
    bones.push(bone);
    known.add(b.name);
  }

  // Parts.
  const parts: RigPart[] = [];
  let total = 0;
  const rawParts = Array.isArray(r.parts) ? r.parts : [];
  if (!Array.isArray(r.parts)) problems.push("rig: parts missing");
  for (let i = 0; i < rawParts.length; i++) {
    const q = rawParts[i];
    if (parts.length >= RIG_MAX_PARTS) { problems.push(`rig: parts past ${RIG_MAX_PARTS} ignored`); break; }
    const label = `part ${i}`;
    if (!isObj(q)) { problems.push(`rig: ${label} skipped (not an object)`); continue; }
    if (typeof q.bone !== "string" || !known.has(q.bone)) { problems.push(`rig: ${label} skipped (bone missing)`); continue; }
    if (typeof q.d !== "string") { problems.push(`rig: ${label} skipped (no path data)`); continue; }
    if (q.d.length > RIG_MAX_PATH) { problems.push(`rig: ${label} skipped (path over ${RIG_MAX_PATH} characters)`); continue; }
    if (total + q.d.length > RIG_MAX_PATH_TOTAL) { problems.push(`rig: ${label} skipped (path data past ${RIG_MAX_PATH_TOTAL} characters in all)`); continue; }
    if (!checkPathData(q.d)) { problems.push(`rig: ${label} skipped (path data does not parse)`); continue; }
    const part: RigPart = { bone: q.bone, d: q.d, z: 0, line };
    if (q.z !== undefined) { if (isNum(q.z)) part.z = clamp(q.z, -1000, 1000); else problems.push(`rig: ${label} z ignored (not a number)`); }
    if (q.line !== undefined) { if (isNum(q.line)) part.line = clamp(q.line, 0, RIG_MAX_LINE); else problems.push(`rig: ${label} line ignored (not a number)`); }
    if (q.fill !== undefined) part.fill = colourName(q.fill, label + " fill");
    if (q.group !== undefined) {
      if (typeof q.group === "string" && BONE_NAME.test(q.group)) part.group = q.group;
      else problems.push(`rig: ${label} group ignored (invalid name)`);
    }
    if (q.slot !== undefined || q.state !== undefined) {
      const states = typeof q.slot === "string" ? (RIG_SLOTS as Record<string, readonly string[]>)[q.slot] : undefined;
      if (!states || typeof q.state !== "string" || !states.includes(q.state)) { problems.push(`rig: ${label} skipped (slot must be eyes open/closed or mouth closed/open/wide)`); continue; }
      part.slot = q.slot as RigSlot;
      part.state = q.state;
    }
    parts.push(part);
    total += q.d.length;
  }
  // Draw order: by z, ties in file order (Array.prototype.sort is stable).
  parts.sort((a, b) => a.z - b.z);

  return { rig: { format: 1, box, ink, line, colours, bones, parts }, problems };
}

// ---- pose ----------------------------------------------------------------------

/**
 * Preset angles per `pose` value, in degrees, positive clockwise, added to the
 * layer's control params. "R" is the arm on the viewer's right in the rest
 * drawing, as in the built-in rigs; raising it is negative, raising the left
 * arm positive.
 */
export const RIG_POSE_PRESETS: Readonly<Record<string, Partial<Record<RigControl, number>>>> = {
  idle: {},
  talk: { armR: -20, foreR: -30, armL: 15, foreL: 20 },
  point: { armR: -80 },
  shrug: { armR: -40, foreR: -80, armL: 40, foreL: 80 },
  cheer: { armR: -120, foreR: -35, armL: 120, foreL: 35 },
  wave: { armR: -110, foreR: -40 },
  present: { armR: -60, foreR: -20, armL: 60, foreL: 20 },
  reach: { armR: -120, foreR: 10 },
};

/** What drives one frame of a rig, read from the layer by the `rig` primitive. */
export interface RigDrive {
  /** Control angles in degrees (pose preset plus layer params). */
  controls: Partial<Record<RigControl, number>>;
  /** Seconds, for sway. */
  t: number;
  breathe: number;
  sway: number;
  /** Effective mouth opening 0..1 (layer value plus the signal when driven). */
  mouth: number;
  /** Effective eye openness 0..1 (layer value times the seeded blink). */
  eyes: number;
}

type M = [number, number, number, number, number, number];
const mul = (p: M, q: M): M => [
  p[0] * q[0] + p[2] * q[1], p[1] * q[0] + p[3] * q[1],
  p[0] * q[2] + p[2] * q[3], p[1] * q[2] + p[3] * q[3],
  p[0] * q[4] + p[2] * q[5] + p[4], p[1] * q[4] + p[3] * q[5] + p[5],
];

/** Each bone's transform from rest-pose units to box units, parents first. */
export function rigBoneMatrices(rig: RigFile, drive: RigDrive): Map<string, M> {
  const out = new Map<string, M>();
  for (const b of rig.bones) {
    let deg = b.rest + (b.control ? drive.controls[b.control] ?? 0 : 0);
    if (b.sway) deg += b.sway.deg * drive.sway * Math.sin((2 * Math.PI * drive.t) / b.sway.period + b.sway.phase);
    const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
    const sy = b.stretch ? 1 + drive.breathe : 1;
    const [px, py] = b.pivot;
    // translate(p) · rotate(a) · scale(1, sy) · translate(-p)
    const local: M = [c, s, -s * sy, c * sy, 0, 0];
    local[4] = px - (local[0] * px + local[2] * py);
    local[5] = py - (local[1] * px + local[3] * py);
    const parent = b.parent ? out.get(b.parent) : undefined;
    out.set(b.name, parent ? mul(parent, local) : local);
  }
  return out;
}

/** The mouth slot state for a mouth value, falling back to a smaller state the rig has. */
export function rigMouthState(mouth: number, has: ReadonlySet<string>): string | null {
  const order = ["closed", "open", "wide"];
  let k = mouth < 0.12 ? 0 : mouth < 0.5 ? 1 : 2;
  while (k >= 0 && !has.has(order[k])) k--;
  return k >= 0 ? order[k] : null;
}

// ---- drawing -------------------------------------------------------------------

const PATHS = new WeakMap<RigFile, Path2D[]>();
const pathsOf = (rig: RigFile): Path2D[] => {
  let p = PATHS.get(rig);
  if (!p) { p = rig.parts.map((q) => new Path2D(q.d)); PATHS.set(rig, p); }
  return p;
};

/**
 * Draw a sanitised rig. `place` is the box-to-canvas transform's scale and
 * offset: the box is scaled so its height is `height` px, centred on `cx`, its
 * bottom edge on `ground`. `colour(name)` resolves a rig colour name (or "" for
 * the foreground) to a CSS colour for the current mode.
 */
export function drawRigFile(
  ctx: CanvasRenderingContext2D,
  rig: RigFile,
  drive: RigDrive,
  place: { cx: number; ground: number; height: number },
  colour: (name: string) => string,
): void {
  const paths = pathsOf(rig);
  const mats = rigBoneMatrices(rig, drive);
  const [w, h] = rig.box;
  const k = place.height / h;
  // The canvas's current transform (a camera may have set one); declared on SKRSContext2D.
  const base = (ctx as unknown as { getTransform(): { a: number; b: number; c: number; d: number; e: number; f: number } }).getTransform();
  const B: M = mul([base.a, base.b, base.c, base.d, base.e, base.f], [k, 0, 0, k, place.cx - (w / 2) * k, place.ground - h * k]);

  const mouthStates = new Set<string>();
  for (const q of rig.parts) if (q.slot === "mouth" && q.state) mouthStates.add(q.state);
  const mouth = rigMouthState(drive.mouth, mouthStates);
  const eyes = drive.eyes < 0.5 ? "closed" : "open";
  const active = (q: RigPart) => (q.slot === "eyes" ? q.state === eyes : q.slot === "mouth" ? q.state === mouth : true);

  const ink = colour(rig.ink);
  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  const at = (q: RigPart) => { const m = mul(B, mats.get(q.bone)!); ctx.setTransform(m[0], m[1], m[2], m[3], m[4], m[5]); };
  const idx: number[] = [];
  for (let i = 0; i < rig.parts.length; i++) if (active(rig.parts[i])) idx.push(i);
  for (let n = 0; n < idx.length;) {
    const q = rig.parts[idx[n]];
    if (q.group !== undefined) {
      // An outline group: every outline first (twice the width), then every fill.
      let end = n;
      while (end < idx.length && rig.parts[idx[end]].group === q.group) end++;
      ctx.strokeStyle = ink;
      for (let j = n; j < end; j++) {
        const g = rig.parts[idx[j]];
        if (g.line <= 0) continue;
        at(g);
        ctx.lineWidth = g.line * 2;
        ctx.stroke(paths[idx[j]]);
      }
      for (let j = n; j < end; j++) {
        const g = rig.parts[idx[j]];
        if (g.fill === undefined) continue;
        at(g);
        ctx.fillStyle = colour(g.fill);
        ctx.fill(paths[idx[j]]);
      }
      n = end;
    } else {
      at(q);
      if (q.fill !== undefined) { ctx.fillStyle = colour(q.fill); ctx.fill(paths[idx[n]]); }
      if (q.line > 0) { ctx.lineWidth = q.line; ctx.strokeStyle = ink; ctx.stroke(paths[idx[n]]); }
      n++;
    }
  }
  ctx.restore();
}

// ---- schema ----------------------------------------------------------------------

/** The JSON Schema (draft 2020-12) of rig file format 1, for model prompts. */
export function rigFileSchema(): Record<string, unknown> {
  const num = (min: number, max: number) => ({ type: "number", minimum: min, maximum: max });
  const point = { type: "array", items: { type: "number" }, minItems: 2, maxItems: 2 };
  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    title: "animspec rig file, format 1",
    description: "A vector character in its rest pose: colours, bones (pivots) and parts (SVG path data on a bone). animspec moves it.",
    type: "object",
    required: ["format", "box", "bones", "parts"],
    properties: {
      format: { const: RIG_FORMAT },
      box: { ...point, description: `design box [width, height] in units, each ${RIG_MIN_BOX}..${RIG_MAX_BOX}; feet on the bottom edge` },
      ink: { type: "string", description: "colour name for outlines" },
      line: { ...num(0, RIG_MAX_LINE), description: `default outline width in units (default ${RIG_DEFAULT_LINE})` },
      colours: {
        type: "object",
        maxProperties: RIG_MAX_COLOURS,
        additionalProperties: {
          type: "object",
          required: ["hex", "role"],
          properties: {
            hex: { type: "string", pattern: HEX.source, description: "colour in creative mode" },
            role: { type: "string", description: "palette role outside creative mode: bg, fg, accent, fg2 or a spec role name" },
          },
        },
      },
      bones: {
        type: "array",
        maxItems: RIG_MAX_BONES,
        description: "parents before children",
        items: {
          type: "object",
          required: ["name", "pivot"],
          properties: {
            name: { type: "string", pattern: BONE_NAME.source },
            parent: { type: "string" },
            pivot: { ...point, description: "joint position in the rest pose, box units" },
            control: { enum: [...RIG_CONTROLS], description: "shared control this bone follows; R is the viewer's right" },
            rest: { ...num(-180, 180), description: "extra rest angle, degrees, positive clockwise" },
            sway: {
              type: "object",
              required: ["deg"],
              properties: { deg: num(0, 45), period: num(0.5, 10), phase: { type: "number" } },
              description: "swings on its own (ears, tails, antennas, cloth)",
            },
            stretch: { type: "boolean", description: "breathing stretches this bone vertically" },
          },
        },
      },
      parts: {
        type: "array",
        maxItems: RIG_MAX_PARTS,
        description: `SVG path data per part at most ${RIG_MAX_PATH} characters, ${RIG_MAX_PATH_TOTAL} in all`,
        items: {
          type: "object",
          required: ["bone", "d"],
          properties: {
            bone: { type: "string" },
            d: { type: "string", maxLength: RIG_MAX_PATH, description: "SVG path data in rest-pose box units" },
            z: { ...num(-1000, 1000), description: "draw order; ties keep file order" },
            fill: { type: "string", description: "colour name; omit for outline only" },
            line: num(0, RIG_MAX_LINE),
            group: { type: "string", description: "parts in one group draw all outlines, then all fills, so joints merge" },
            slot: { enum: Object.keys(RIG_SLOTS) },
            state: { enum: [...new Set(Object.values(RIG_SLOTS).flat())], description: "eyes: open/closed; mouth: closed/open/wide" },
          },
        },
      },
    },
  };
}
