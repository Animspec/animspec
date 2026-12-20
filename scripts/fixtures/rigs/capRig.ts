/**
 * A rig at every cap of format 1 (spec 040, SC-004): 32 bones, 256 parts,
 * 32,000 characters of path data, 16 colours, outline groups and both slots.
 * Built by a deterministic function, so it is the same on every run; the
 * budget gate draws it at 1920 x 1080 on a loud frame.
 */
import { RIG_MAX_BONES, RIG_MAX_COLOURS, RIG_MAX_PARTS, RIG_MAX_PATH_TOTAL } from "../../../src/rigFile";

const CONTROLS = ["lean", "head", "armR", "foreR", "handR", "armL", "foreL", "handL", "legR", "legL"];

export function capRig(): Record<string, unknown> {
  const colours: Record<string, { hex: string; role: string }> = {};
  for (let i = 0; i < RIG_MAX_COLOURS; i++) colours[`c${i}`] = { hex: `#${((i * 0x0f0f0f + 0x203040) & 0xffffff).toString(16).padStart(6, "0")}`, role: ["bg", "fg", "accent", "fg2"][i % 4] };
  const bones = Array.from({ length: RIG_MAX_BONES }, (_, i) => ({
    name: `b${i}`,
    ...(i > 0 ? { parent: `b${Math.floor((i - 1) / 2)}` } : {}),
    pivot: [300 + 8 * Math.sin(i), 780 - 22 * i],
    ...(i < CONTROLS.length ? { control: CONTROLS[i] } : {}),
    ...(i % 3 === 0 ? { sway: { deg: 8, period: 2, phase: i } } : {}),
    ...(i === 1 ? { stretch: true } : {}),
  }));
  // Each part: a closed curvy blob of cubic segments, padded to an equal share of the path budget.
  const share = Math.floor(RIG_MAX_PATH_TOTAL / RIG_MAX_PARTS);
  const parts = Array.from({ length: RIG_MAX_PARTS }, (_, i) => {
    const cx = 60 + ((i * 37) % 480), cy = 60 + ((i * 53) % 700), r = 18 + (i % 7) * 4;
    let d = `M${cx - r} ${cy}`;
    let k = 0;
    while (true) {
      const a = (k * Math.PI) / 3;
      const seg = ` C${(cx + r * Math.cos(a)).toFixed(1)} ${(cy - r).toFixed(1)} ${(cx + r).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)} ${(cx - r * 0.9).toFixed(1)} ${(cy + 0.1 * k).toFixed(1)}`;
      if (d.length + seg.length + 2 > share) break;
      d += seg;
      k++;
    }
    while (d.length + 14 <= share - 2) d += ` L${cx + (k % 9)} ${cy + 1}`, k++;
    // Pad with separators (valid path data) to exactly the per-part share.
    d = d.padEnd(share - 2) + " Z";
    const part: Record<string, unknown> = { bone: `b${i % RIG_MAX_BONES}`, d, z: i % 11, fill: `c${i % RIG_MAX_COLOURS}`, line: 3 + (i % 3) };
    if (i % 4 === 0) part.group = `g${i % 3}`;
    if (i === 250) Object.assign(part, { slot: "eyes", state: "open" });
    if (i === 251) Object.assign(part, { slot: "eyes", state: "closed" });
    if (i === 252) Object.assign(part, { slot: "mouth", state: "closed" });
    if (i === 253) Object.assign(part, { slot: "mouth", state: "open" });
    if (i === 254) Object.assign(part, { slot: "mouth", state: "wide" });
    return part;
  });
  return { format: 1, box: [600, 800], ink: "c1", line: 4, colours, bones, parts };
}
