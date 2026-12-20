# Data model: Vector characters from rig files

## AssetRecord (changed)

| Kind | Fields | Rules |
|---|---|---|
| image (default) | `sha256`, `width`, `height` | as spec 022 |
| rig | `kind: "rig"`, `sha256` | sha256 64 lowercase hex; no size |

Shared: id matches the role-name pattern; at most 32 assets of all kinds; sorted-key reading; drops are reported.

## RigFile (format version 1)

| Field | Type | Rules |
|---|---|---|
| `format` | `1` | other values: the whole file is rejected |
| `box` | `[w, h]` | design box in units, 16…4,096 each; the rest pose is drawn in it, feet on its bottom edge |
| `ink` | colour name | outline colour; missing or unknown: `fg` role, black hex |
| `line` | number | default outline width for parts, 0…32 (default 4) |
| `colours` | map name → Colour | at most 16; names are letters, digits, `_` and `-` |
| `bones` | Bone[] | at most 32; parents listed before children |
| `parts` | Part[] | at most 256; path data ≤ 4,000 chars each, ≤ 32,000 in all |

## Colour

`{ hex: "#rrggbb" | "#rgb", role: "bg" | "fg" | "accent" | "fg2" | <spec role name> }`.

## Bone

| Field | Type | Rules |
|---|---|---|
| `name` | string | letters, digits, `_` and `-`, starting with a letter, at most 32; unique |
| `parent` | bone name | optional; must be an earlier bone, else the bone and its descendants are skipped |
| `pivot` | `[x, y]` | inside the box (±50% margin) |
| `control` | Control | optional; each control used by at most one bone (first wins) |
| `rest` | degrees | −180…180, default 0 |
| `sway` | `{ deg, period, phase }` | deg 0…45, period 0.5…10 s (default 3), phase radians |
| `stretch` | boolean | breathing scales this bone vertically |

Control: `armR`, `foreR`, `handR`, `armL`, `foreL`, `handL`, `head`, `lean`, `legR`, `legL`.

## Part

| Field | Type | Rules |
|---|---|---|
| `bone` | bone name | must exist (after skipping), else the part is skipped |
| `d` | SVG path data | checked by the path tokenizer, else skipped |
| `z` | number | draw order, −1,000…1,000; ties keep file order |
| `fill` | colour name | optional (no fill); unknown name: `fg` |
| `line` | number | outline width in units, 0…32 (0: no outline); default the file's `line` |
| `group` | string | optional outline group |
| `slot` / `state` | `eyes`: `open`/`closed`; `mouth`: `closed`/`open`/`wide` | other values: the part is skipped |

## Sanitised rig (internal)

Bones in parent order with resolved parent indices; parts sorted by `z` (stable); groups resolved; colours
resolved per mode at draw time; problems listed. Memoised by input object identity.

## State per frame (derived, never stored)

Mirroring (`flip`) applies after placement, about `x`. Control angles = pose preset + layer param (+ `bind`); head = `headAngle`; sway angle per bone from time; breathe
scale; mouth state from mouth value; eye state from blink and `eyeOpen`.
