/**
 * In-code rig file (spec 040) for gate probes and reference cases: `rigprobe`,
 * a small original character (a round sprout with a leaf on its head) that
 * uses every feature of format 1 — controls, a sway bone, a breathing bone,
 * an outline group, both eye states and all three mouth states — so the gates
 * exercise the whole rig-file path. Plain data; nothing here runs.
 */
export const RIG_PROBE: Readonly<Record<string, unknown>> = Object.freeze({
  format: 1,
  box: [200, 300],
  ink: "ink",
  line: 4,
  colours: {
    ink: { hex: "#2a2320", role: "fg" },
    body: { hex: "#8fd18a", role: "bg" },
    belly: { hex: "#e8f5d0", role: "bg" },
    leaf: { hex: "#3f9a4c", role: "accent" },
    cheek: { hex: "#f29a8a", role: "accent" },
    mouth: { hex: "#7a2c2c", role: "fg" },
  },
  bones: [
    { name: "hip", pivot: [100, 250], control: "lean" },
    { name: "body", parent: "hip", pivot: [100, 250], stretch: true },
    { name: "head", parent: "body", pivot: [100, 140], control: "head" },
    { name: "leaf", parent: "head", pivot: [100, 62], sway: { deg: 12, period: 2, phase: 0.4 } },
    { name: "armR", parent: "body", pivot: [146, 160], control: "armR" },
    { name: "foreR", parent: "armR", pivot: [154, 200], control: "foreR" },
    { name: "armL", parent: "body", pivot: [54, 160], control: "armL" },
    { name: "foreL", parent: "armL", pivot: [46, 200], control: "foreL" },
    { name: "legR", parent: "hip", pivot: [122, 250], control: "legR" },
    { name: "legL", parent: "hip", pivot: [78, 250], control: "legL" },
  ],
  parts: [
    { bone: "legL", d: "M66 248 L90 248 L88 292 L62 292 Z", z: 0, fill: "body", group: "skin" },
    { bone: "legR", d: "M110 248 L134 248 L138 292 L112 292 Z", z: 0, fill: "body", group: "skin" },
    { bone: "armL", d: "M58 152 L38 158 L42 204 L58 202 Z", z: 1, fill: "body", group: "skin" },
    { bone: "foreL", d: "M42 198 L58 200 L52 236 A10 10 0 0 1 34 232 Z", z: 1, fill: "body", group: "skin" },
    { bone: "armR", d: "M142 152 L162 158 L158 204 L142 202 Z", z: 1, fill: "body", group: "skin" },
    { bone: "foreR", d: "M158 198 L142 200 L148 236 A10 10 0 0 0 166 232 Z", z: 1, fill: "body", group: "skin" },
    { bone: "body", d: "M100 130 C150 130 156 196 150 230 C146 256 54 256 50 230 C44 196 50 130 100 130 Z", z: 2, fill: "body", group: "skin" },
    { bone: "body", d: "M100 170 C128 170 132 236 100 240 C68 236 72 170 100 170 Z", z: 3, fill: "belly", line: 0 },
    { bone: "leaf", d: "M100 64 C96 40 112 24 132 22 C130 44 118 60 100 64 Z", z: 4, fill: "leaf" },
    { bone: "head", d: "M100 60 C150 60 160 100 156 126 C150 156 50 156 44 126 C40 100 50 60 100 60 Z", z: 5, fill: "body" },
    { bone: "head", d: "M58 118 a9 6 0 1 0 18 0 a9 6 0 1 0 -18 0 Z M124 118 a9 6 0 1 0 18 0 a9 6 0 1 0 -18 0 Z", z: 6, fill: "cheek", line: 0 },
    { bone: "head", d: "M74 96 a7 9 0 1 0 14 0 a7 9 0 1 0 -14 0 Z M112 96 a7 9 0 1 0 14 0 a7 9 0 1 0 -14 0 Z", z: 7, fill: "ink", line: 0, slot: "eyes", state: "open" },
    { bone: "head", d: "M72 98 L90 98 M110 98 L128 98", z: 7, line: 4, slot: "eyes", state: "closed" },
    { bone: "head", d: "M90 128 L110 128", z: 8, line: 4, slot: "mouth", state: "closed" },
    { bone: "head", d: "M88 124 Q100 140 112 124 Z", z: 8, fill: "mouth", line: 3, slot: "mouth", state: "open" },
    { bone: "head", d: "M86 120 Q100 152 114 120 Z", z: 8, fill: "mouth", line: 3, slot: "mouth", state: "wide" },
  ],
});
