/**
 * Rig-file engine spike: draws ANY vector character described as data.
 *
 * A rig file (rigs/<name>.json) holds, in the character's rest pose:
 *   size    [w, h]             the design box
 *   colours {name: [hex, role]} creative colour and palette role (bg, fg, accent)
 *   ink     colour name         outline colour
 *   bones   [{name, parent, pivot:[x,y], control?, rest?, sway?:{deg, phase}, stretch?}]
 *   parts   [{bone, z, d, fill?, line?, group?, slot?, state?}]  d: SVG path data
 * The engine supplies the motion every rig shares: named controls (armR, head, ...)
 * from the spec, blinking (slot "eyes": open/closed), talking (slot "mouth": 0/1/2
 * by signal level), sway, breathing. Parts in one group are drawn outlines first,
 * fills second, so joints merge. Data, not code: nothing in a rig runs.
 */
import { readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";

const { Path2D } = createRequire(import.meta.resolve("animspec"))("@napi-rs/canvas");
const TAU = Math.PI * 2;
const MAX_BONES = 32, MAX_PARTS = 600, MAX_D = 6000;
const CONTROLS = ["armR", "foreR", "handR", "armL", "foreL", "handL", "head", "lean", "legR", "legL"];

/** Validate and prepare a rig; invalid bones and parts are skipped, never fatal. */
function compile(r) {
  const bones = new Map();
  for (const b of (Array.isArray(r.bones) ? r.bones : []).slice(0, MAX_BONES)) {
    if (typeof b?.name !== "string" || !Array.isArray(b.pivot) || bones.has(b.name)) continue;
    if (b.parent != null && !bones.has(b.parent)) continue; // parents must come first
    bones.set(b.name, { ...b, rest: Number(b.rest) || 0 });
  }
  const parts = [];
  for (const [i, q] of (Array.isArray(r.parts) ? r.parts : []).slice(0, MAX_PARTS).entries()) {
    if (typeof q?.d !== "string" || q.d.length > MAX_D || !bones.has(q.bone)) continue;
    let path;
    try { path = new Path2D(q.d); } catch { continue; }
    parts.push({ ...q, path, order: i, z: Number(q.z) || 0 });
  }
  parts.sort((a, b) => a.z - b.z || a.order - b.order);
  return { name: r.name, size: r.size ?? [600, 800], colours: r.colours ?? {}, ink: r.ink ?? "ink", line: r.line ?? 5, bones, parts };
}

const RIGS = {};
const dir = new URL("./rigs/", import.meta.url);
for (const f of readdirSync(dir)) if (f.endsWith(".json")) { const r = compile(JSON.parse(readFileSync(new URL(f, dir), "utf8"))); RIGS[r.name] = r; }

const n = (l, k, d) => (typeof l[k] === "number" && Number.isFinite(l[k]) ? l[k] : d);
const e = (l, k, d) => (typeof l[k] === "string" ? l[k] : d);
const clamp01 = (v) => Math.max(0, Math.min(1, v));

const params = {
  rig: { type: "string", default: Object.keys(RIGS)[0] ?? "", maxLen: 32, desc: "rig name" },
  ...Object.fromEntries(CONTROLS.map((c) => [c, { type: "number", min: -180, max: 180, default: 0, desc: `${c}, degrees, positive clockwise` }])),
  breathe: { type: "number", min: 0, max: 0.1, default: 0, desc: "stretch of bones marked stretch" },
  mouth: { type: "number", min: 0, max: 1, default: 0, desc: "mouth open, added to the signal" },
  drive: { type: "enum", values: ["level", "none"], default: "level", desc: "level: talk with the signal" },
  blink: { type: "enum", values: ["on", "off"], default: "on", desc: "blink every few seconds" },
  sway: { type: "number", min: 0, max: 1, default: 0.5, desc: "secondary motion amount" },
  swayHz: { type: "number", min: 0, max: 3, default: 0.6, desc: "secondary motion frequency" },
  x: { type: "number", min: -0.5, max: 1.5, default: 0.5, desc: "centre x" },
  y: { type: "number", min: -0.5, max: 1.5, default: 0.5, desc: "centre y" },
  size: { type: "number", min: 0.05, max: 2, default: 0.9, desc: "height, frame fraction" },
};

function draw(ctx, d, f, l, p, x) {
  const rig = RIGS[e(l, "rig", "")];
  if (!rig) return;
  const creative = x.creative === true && x.pixel !== true, t = f.t;
  const colour = (name) => {
    const c = rig.colours[name];
    if (!c) return creative ? "#000000" : p.fg;
    return creative ? c[0] : p[c[1]] ?? p.fg;
  };
  // Swap slots.
  const amp = e(l, "drive", "level") === "level" ? clamp01(((f.amplitude ?? 0) - 0.3) * 2.2) : 0;
  const m = clamp01(n(l, "mouth", 0) + amp);
  const mouthState = m < 0.15 ? 0 : m < 0.55 ? 1 : 2;
  const bp = (t % 3.7) / 3.7;
  const eyes = e(l, "blink", "on") === "on" && bp < 0.04 ? "closed" : "open";
  const active = (q) => (q.slot === "eyes" ? q.state === eyes : q.slot === "mouth" ? Number(q.state) === mouthState : true);
  // Bone poses as transforms about their pivots, in rest-pose coordinates.
  const sway = n(l, "sway", 0.5) * 2, hz = n(l, "swayHz", 0.6), breathe = n(l, "breathe", 0);
  const angle = (b) => (b.rest + (b.control ? n(l, b.control, 0) : 0) + (b.sway ? b.sway.deg * sway * Math.sin(TAU * hz * t + (b.sway.phase ?? 0)) : 0)) * Math.PI / 180;
  const apply = (name) => {
    const b = rig.bones.get(name);
    if (b.parent != null) apply(b.parent);
    ctx.translate(b.pivot[0], b.pivot[1]);
    ctx.rotate(angle(b));
    if (b.stretch) ctx.scale(1, 1 + breathe);
    ctx.translate(-b.pivot[0], -b.pivot[1]);
  };
  const [w, h] = rig.size, s = (n(l, "size", 0.9) * d.height) / h;
  ctx.save();
  ctx.translate(n(l, "x", 0.5) * d.width, n(l, "y", 0.5) * d.height);
  ctx.scale(s, s);
  ctx.translate(-w / 2, -h / 2);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  const base = ctx.getTransform();
  const ink = colour(rig.ink);
  const one = (q, mode) => {
    ctx.save();
    ctx.setTransform(base);
    apply(q.bone);
    const line = q.line ?? rig.line;
    if (mode !== "fill" && line > 0) { ctx.lineWidth = mode === "outline" ? line * 2 : line; ctx.strokeStyle = ink; ctx.stroke(q.path); }
    if (mode !== "outline" && q.fill) { ctx.fillStyle = colour(q.fill); ctx.fill(q.path); }
    if (mode === "both" && line > 0 && q.fill) { ctx.lineWidth = line; ctx.strokeStyle = ink; ctx.stroke(q.path); }
    ctx.restore();
  };
  const parts = rig.parts.filter(active);
  for (let i = 0; i < parts.length; ) {
    const q = parts[i];
    if (q.group) {
      let j = i;
      while (j < parts.length && parts[j].group === q.group) j++;
      for (let k = i; k < j; k++) one(parts[k], "outline");
      for (let k = i; k < j; k++) one(parts[k], "fill");
      i = j;
    } else {
      // Fill then outline (an outline-only part has no fill).
      ctx.save(); ctx.setTransform(base); apply(q.bone);
      if (q.fill) { ctx.fillStyle = colour(q.fill); ctx.fill(q.path); }
      const line = q.line ?? rig.line;
      if (line > 0) { ctx.lineWidth = line; ctx.strokeStyle = ink; ctx.stroke(q.path); }
      ctx.restore();
      i++;
    }
  }
  ctx.restore();
}

export default {
  id: "rigspike",
  version: "0.0.1",
  licence: "Apache-2.0",
  primitives: [{ type: "character", category: "sprite", tier: "external", description: "any vector character from a rig file (spike)", params, draw }],
};
