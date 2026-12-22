# Rig files: draw any character

A **rig file** describes a vector character as data. The character can look like anything: a rabbit, a robot, a
person, a teapot with arms. animspec supplies the motion every character shares: poses, talking, blinking, sway and
breathing. Spec 040, vocabulary 34.

![The eight pose presets on two characters written only as rig files](/rig-files/poses.png)

*Both characters are rig files in `examples/rigs/`: `rabbit.json` and `robot.json`. Every pose preset, left to right:
idle, talk, point, shrug, cheer, wave, present, reach.*

Already have a painted PNG? The [Character field guide](https://animspec.github.io/character-guide/)
shows how to bend one illustration with the separate `@animspec/puppet` plugin.
For a character that needs independent eye and mouth shapes, keep reading about vector rig files.

## Use one in a spec

Declare the rig file as an asset with its sha256, as you would an image, and name it on a `rig` layer with
`rigAsset`:

```jsonc
{
  "background": "white",
  "assets": { "rabbit": { "kind": "rig", "sha256": "<sha256 of rabbit.json>" } },
  "layers": [{
    "type": "rig", "rigAsset": "rabbit", "x": 0.5, "y": 0.95, "scale": 0.9,
    "pose": "talk",
    "bind": { "armR": { "from": "osc", "wave": "sine", "period": 2, "out": [-110, -10] } }
  }]
}
```

```bash
npx animspec render examples/rigs/rabbit-spec.json --signal talk.asft --creative --png frames/
```

- The CLI reads `<asset id>.json` from the folder beside the spec (or `--assets <dir>`), checks its sha256 and caps
  it at 64 KiB. A wrong digest, a missing file or a file over the cap fails with exit 5 before anything renders.
- In code, pass the parsed object in `assets`, keyed by the asset id. The library never reads files.
- `scale` is the height of the design box as a share of the frame height. `x` is the box's centre; `y` is where
  the bottom edge of the box stands, so draw the feet on the box's bottom edge.
- With `rigAsset` empty, the layer draws the built-in `host`, `bot` or `cel` rig exactly as before.

## What the spec controls

| param | range | moves |
|---|---|---|
| `pose` | `idle`, `talk`, `point`, `shrug`, `cheer`, `wave`, `present`, `reach` | a preset for the arms (see the picture) |
| `armR`, `foreR`, `handR` | −180…180° | the upper arm, forearm and hand on the viewer's right; negative raises |
| `armL`, `foreL`, `handL` | −180…180° | the same on the viewer's left; positive raises |
| `headAngle` | as on the built-in rigs | the head |
| `lean` | −30…30° | the body |
| `legR`, `legL` | −60…60° | the legs |
| `mouthOpen`, `drive` | as on the built-in rigs | talking: `drive: "amplitude"` adds the signal's level to `mouthOpen` |
| `eyeOpen` | as on the built-in rigs | the eyes; the seeded blink closes them for 3 frames in 57 |
| `breathe` | 0…0.1 | how far breathing stretches the bones marked `stretch` |
| `sway` | 0…2 (default 1) | a multiplier on the swing of ears, tails, antennas and cloth |
| `flip` | true or false | mirrors the character about `x`, so two characters can face each other |

Arm angles add to the pose preset, so `pose: "wave"` with `foreR: 20` waves with a straighter arm. Any numeric
control can be bound to the signal or an oscillator with `bind`. A control the rig does not map is ignored.

Everything is a closed form of time, the signal and the seed, so any frame renders alone and repeat renders are
byte-identical.

## Two characters in a scene

Put two `rig` layers side by side and set `flip: true` on the one on the right. To take turns talking, use a
`sequence` with one clip per line of dialogue and `drive: "amplitude"` only on the speaker.
`examples/rigs/dialogue.json` does this with the rabbit and the robot. Inside each clip, time starts again at the
clip's frame 0, so a cut behaves like a film edit.

## The file

```jsonc
{
  "format": 1,
  "box": [200, 300],                 // design box, width and height; the rest pose is drawn inside it
  "ink": "ink",                      // the colour name used for outlines
  "line": 4,                         // default outline width in box units
  "colours": {
    "ink":  { "hex": "#2b1d14", "role": "fg" },
    "fur":  { "hex": "#d9965a", "role": "bg" },
    "cheek": { "hex": "#f0a0a0", "role": "accent" }
  },
  "bones": [
    { "name": "root", "pivot": [100, 290] },
    { "name": "body", "parent": "root", "pivot": [100, 200], "control": "lean", "stretch": true },
    { "name": "head", "parent": "body", "pivot": [100, 120], "control": "head" },
    { "name": "earL", "parent": "head", "pivot": [80, 60], "sway": { "deg": 6, "period": 2, "phase": 0 } },
    { "name": "armR", "parent": "body", "pivot": [130, 140], "control": "armR" }
  ],
  "parts": [
    { "bone": "body", "d": "M70 140 C60 220 140 220 130 140 Z", "fill": "fur", "group": "body", "z": 1 },
    { "bone": "head", "d": "M100 70 a40 40 0 1 0 0.1 0 Z", "fill": "fur", "group": "body", "z": 2 },
    { "bone": "head", "d": "M88 112 h24", "slot": "mouth", "state": "closed", "z": 5 },
    { "bone": "head", "d": "M90 110 q10 14 20 0 Z", "fill": "ink", "slot": "mouth", "state": "open", "z": 5 }
  ]
}
```

- **Bones** are pivots in the rest pose, in box units, with y pointing down. A parent must be listed before its
  children; a bone with no parent hangs from the character's placement. A `root` bone at the feet with no control is
  the usual start; legs usually hang from it, so `lean` tilts the body above them. `control` takes one of the shared
  controls (`armR`, `foreR`, `handR`, `armL`, `foreL`, `handL`, `head`, `lean`, `legR`, `legL`).
- **Angles** are degrees, positive clockwise on screen, for every control, `rest` and the pose presets. That is why
  a negative `armR` raises the arm on the viewer's right and a positive `armL` raises the left one. `flip` mirrors the
  finished drawing, so a flipped character's raised right arm appears on the other side.
- **Sway** swings a bone by up to `deg` degrees (0–45) over `period` seconds (0.5–10, default 3); `phase` is an
  offset in radians. `stretch` lets breathing stretch the bone vertically.
- **Parts** are SVG path data (`M L H V C S Q T A Z`, upper or lower case) on a bone, drawn in `z` order. `fill`
  names a colour; leave it out for an outline only. Outlines always draw in the `ink` colour; a part's `line` is
  its outline width (default: the file's `line`), and `line: 0` draws no outline. For a line in another colour,
  draw it as a thin filled shape.
- **Outline groups**: parts with the same `group` that come next to each other in draw order draw all their
  outlines first (at twice the width) and their fills second, so the joins between them disappear. A part with a
  higher `z` and no group draws on top of the whole group, which suits a belly patch or a face.
- **Slots**: `eyes` has the states `open` and `closed`; `mouth` has `closed`, `open` and `wide`. A state can have
  several parts (eye whites and pupils, say). The mouth state comes from how open the mouth is: closed below 0.12,
  open below 0.5, wide above. A missing state falls back to the next smaller one.
- Names are letters, digits, `_` and `-`, starting with a letter, up to 32 characters.

The full JSON Schema is `rigFileSchema()`, exported from `animspec`; `sanitizeRig(object)` returns the rig as it
will be drawn and the list of problems.

## Colours

In creative mode (`--creative`) each colour draws in its `hex`. Otherwise it draws in its palette `role` (`bg`,
`fg`, `accent`, `fg2`, or a role name the spec defines), so a rig follows the spec's palette and theme like every
other primitive.

## Limits, and what happens to a bad file

| limit | value |
|---|---|
| bones | 32 |
| parts | 256 |
| path data | 4,000 characters per part, 32,000 in all |
| colours | 16 |
| file size | 64 KiB |
| box sides | 16…4,096 |

A rig at every limit draws in about 500 counted operations and 11 ms at 1920×1080, well inside the frame budget
(3,000 operations, 50 ms); twelve of them in one scene stay inside the scene budget. A rig file is data and nothing
in it runs.

A broken rig never stops a render. A bone whose parent is missing, a part on a missing bone, a path that does not
parse or a value of the wrong type is skipped and named in `sanitizeRig`'s problems; a file that is not format 1
draws nothing. The validator drops a `rig` layer whose `rigAsset` is not a declared rig asset, with a message.

## Asking a model for a character

Give a model the schema (`rigFileSchema()`), this page's file example and the picture of the poses, then ask for
the character. Things that help:

- Draw the rest pose upright, facing the viewer, arms hanging down, inside the box.
- Put each arm on three bones (upper arm, forearm, hand) with pivots at the shoulder, elbow and wrist, and give them
  the shared controls.
- Give the head its own bone with `control: "head"`, and the eyes and mouth their slot states.
- Use outline groups for the body parts that should look like one shape.
- Check the result with `sanitizeRig` and render one frame before writing a whole clip.

Do not ask for a recognisable existing character; ask for an original one.
