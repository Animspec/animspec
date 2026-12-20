/**
 * Malformed and oversized rig files (spec 040, SC-005). Each case names the
 * problem `sanitizeRig` must report and what must survive. None may throw.
 */
const base = () => ({
  format: 1,
  box: [100, 100],
  ink: "ink",
  colours: { ink: { hex: "#000000", role: "fg" }, body: { hex: "#cc8844", role: "bg" } },
  bones: [{ name: "root", pivot: [50, 90] }, { name: "head", parent: "root", pivot: [50, 40], control: "head" }],
  parts: [
    { bone: "root", d: "M30 50 L70 50 L70 95 L30 95 Z", fill: "body" },
    { bone: "head", d: "M30 10 L70 10 L70 50 L30 50 Z", fill: "body", z: 1 },
  ],
});

type Case = { name: string; rig: unknown; problem: string; rigNull?: boolean; bones?: number; parts?: number };

const square = (i: number) => `M${i % 90} 0 h5 v5 h-5 Z`;

export const MALFORMED_RIGS: Case[] = [
  { name: "not an object", rig: "a rig", problem: "rig: not an object", rigNull: true },
  { name: "an array", rig: [1, 2, 3], problem: "rig: not an object", rigNull: true },
  { name: "wrong format", rig: { ...base(), format: 2 }, problem: "rig: format must be 1", rigNull: true },
  { name: "missing parent", rig: { ...base(), bones: [{ name: "root", pivot: [50, 90] }, { name: "arm", parent: "ghost", pivot: [10, 10] }] }, problem: "rig: bone arm skipped (parent missing or listed later)", bones: 1, parts: 1 },
  { name: "parent listed after child", rig: { ...base(), bones: [{ name: "head", parent: "root", pivot: [50, 40] }, { name: "root", pivot: [50, 90] }] }, problem: "rig: bone head skipped (parent missing or listed later)", bones: 1, parts: 1 },
  { name: "duplicate bone name", rig: { ...base(), bones: [{ name: "root", pivot: [50, 90] }, { name: "root", pivot: [10, 10] }, { name: "head", parent: "root", pivot: [50, 40] }] }, problem: "rig: bone root skipped (duplicate name)", bones: 2, parts: 2 },
  { name: "part on a missing bone", rig: { ...base(), parts: [...base().parts, { bone: "tail", d: "M0 0 L1 1" }] }, problem: "rig: part 2 skipped (bone missing)", bones: 2, parts: 2 },
  { name: "unparseable path", rig: { ...base(), parts: [...base().parts, { bone: "root", d: "M0 0 L 10 banana" }] }, problem: "rig: part 2 skipped (path data does not parse)", parts: 2 },
  { name: "path without a first move", rig: { ...base(), parts: [...base().parts, { bone: "root", d: "L10 10 L20 20" }] }, problem: "rig: part 2 skipped (path data does not parse)", parts: 2 },
  { name: "bad slot state", rig: { ...base(), parts: [...base().parts, { bone: "head", d: "M40 30 h20", slot: "mouth", state: "huge" }] }, problem: "rig: part 2 skipped (slot must be eyes open/closed or mouth closed/open/wide)", parts: 2 },
  { name: "unknown colour name", rig: { ...base(), parts: [{ bone: "root", d: "M30 50 L70 50 L70 95 Z", fill: "purple" }] }, problem: "rig: part 0 fill names an unknown colour; the foreground is used", parts: 1 },
  { name: "bad colour hex", rig: { ...base(), colours: { ink: { hex: "black", role: "fg" } } }, problem: "rig: colour ink skipped (hex must be #rgb or #rrggbb)" },
  { name: "300 parts", rig: { ...base(), parts: Array.from({ length: 300 }, (_, i) => ({ bone: "root", d: square(i) })) }, problem: "rig: parts past 256 ignored", parts: 256 },
  { name: "40 bones", rig: { ...base(), bones: Array.from({ length: 40 }, (_, i) => ({ name: `b${i}`, pivot: [i, i] })), parts: [] }, problem: "rig: bones past 32 ignored", bones: 32, parts: 0 },
  { name: "a 5,000-character path", rig: { ...base(), parts: [{ bone: "root", d: "M0 0" + " L1 1".repeat(1000) }] }, problem: "rig: part 0 skipped (path over 4000 characters)", parts: 0 },
  { name: "path data past 32,000 in all", rig: { ...base(), parts: Array.from({ length: 10 }, () => ({ bone: "root", d: "M0 0" + " L1 1".repeat(700) })) }, problem: "rig: part 9 skipped (path data past 32000 characters in all)", parts: 9 },
  { name: "wrong field types", rig: { ...base(), box: "big", bones: "none", parts: {} }, problem: "rig: bones missing", bones: 0, parts: 0 },
  { name: "unknown control", rig: { ...base(), bones: [{ name: "root", pivot: [50, 90], control: "tentacle" }] }, problem: "rig: bone root control ignored (unknown control)", bones: 1, parts: 1 },
  { name: "numbers out of range", rig: { ...base(), box: [1, 99999] }, problem: "rig: box clamped to 16..4096", parts: 2 },
];
