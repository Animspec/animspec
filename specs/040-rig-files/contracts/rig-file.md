# Contract: rig file, format 1

A rig file is UTF-8 JSON, at most 64 KiB, declared in a spec as `assets.<id> = { "kind": "rig", "sha256": … }`
and supplied by the host as the parsed object. Field rules: data-model.md. `sanitizeRig(raw)` never throws.

## Minimal example

```json
{
  "format": 1,
  "box": [200, 300],
  "ink": "ink",
  "line": 4,
  "colours": {
    "ink":  { "hex": "#2b2118", "role": "fg" },
    "body": { "hex": "#e8a15c", "role": "bg" },
    "eye":  { "hex": "#2b2118", "role": "fg" }
  },
  "bones": [
    { "name": "torso", "pivot": [100, 220], "control": "lean", "stretch": true },
    { "name": "head",  "parent": "torso", "pivot": [100, 150], "control": "head" },
    { "name": "armr",  "parent": "torso", "pivot": [70, 160], "control": "armR" },
    { "name": "ear",   "parent": "head",  "pivot": [80, 60], "sway": { "deg": 6, "period": 2.5, "phase": 0 } }
  ],
  "parts": [
    { "bone": "torso", "d": "M70 160 L130 160 L135 260 L65 260 Z", "z": 0, "fill": "body", "line": 4, "group": "skin" },
    { "bone": "head",  "d": "M60 110 A40 40 0 1 1 140 110 A40 40 0 1 1 60 110 Z", "z": 2, "fill": "body", "line": 4, "group": "skin" },
    { "bone": "armr",  "d": "M70 160 L45 230 L58 234 L80 170 Z", "z": 1, "fill": "body", "line": 4, "group": "skin" },
    { "bone": "ear",   "d": "M70 80 L60 20 L90 75 Z", "z": 3, "fill": "body", "line": 4 },
    { "bone": "head",  "d": "M85 105 h6 v8 h-6 Z", "z": 4, "fill": "eye", "slot": "eyes", "state": "open" },
    { "bone": "head",  "d": "M83 110 h10", "z": 4, "line": 3, "slot": "eyes", "state": "closed" },
    { "bone": "head",  "d": "M92 130 h16", "z": 4, "line": 3, "slot": "mouth", "state": "closed" },
    { "bone": "head",  "d": "M92 128 q8 10 16 0 Z", "z": 4, "fill": "eye", "slot": "mouth", "state": "open" }
  ]
}
```

## Placement

The box is scaled so its height is `scale × frame height`, centred on `x`, its bottom edge on `y` (the ground line,
as the built-in rigs). Units are the box's.

## Pose presets (degrees, positive clockwise; added to the number params)

| pose | armR | foreR | armL | foreL |
|---|---|---|---|---|
| idle | 0 | 0 | 0 | 0 |
| talk | −20 | −30 | 15 | 20 |
| point | −80 | 0 | 0 | 0 |
| shrug | −40 | −80 | 40 | 80 |
| cheer | −120 | −35 | 120 | 35 |
| wave | −110 | −40 | 0 | 0 |
| present | −60 | −20 | 60 | 20 |
| reach | −120 | 10 | 0 | 0 |

Presets assume arms hanging down at rest. "R" is the arm on the viewer's right in the rest drawing, as in the built-in
rigs (`wave` raises the arm on the viewer's right); raising it is negative, raising the left arm positive. With
`flip`, the same arm is drawn on the viewer's left.
Angles are in the character's own frame; `flip` mirrors the drawn result, so a mirrored character's positive angle
turns anticlockwise on screen. Values were confirmed on the rabbit, the robot and
the probe rig (2026-12-20); `cheer` and `wave` were opened outward so the hands clear the face.

## Failure handling

| Input | Result |
|---|---|
| not an object, wrong `format`, file over 64 KiB | no rig: the layer draws nothing; one problem |
| bone with missing/later/duplicate parent or name | bone and descendants skipped; reported |
| part on a skipped or unknown bone; bad path; bad slot/state | part skipped; reported |
| unknown colour name | `fg` role / black hex; reported |
| over a cap | entries past it ignored; reported once per cap |
| wrong field types, out-of-range numbers | clamped to bounds, or the entry skipped if it cannot be read; reported |
