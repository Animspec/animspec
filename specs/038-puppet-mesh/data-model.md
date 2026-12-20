# Data model: Puppet mesh plugin

## Puppet layer (`ext:puppet/mesh`)

A layer in a spec that declares `"plugins": { "puppet": { "version": "<exact>" } }`. Every param is clamped by the
validator to the bounds in [contracts/mesh-params.md](contracts/mesh-params.md).

| Field | Meaning |
| --- | --- |
| `asset` | id of a declared image asset (spec 022); default `main` |
| `bones` | the bone list (see Bone); default a two-bone spine and head |
| `r0`..`r7` | rotation of bone slot 0–7, degrees |
| `s0`..`s7` | stretch of bone slot 0–7 along its axis (0 = none) |
| `sway`, `sway2` | sway frequencies, Hz (0 = off) |
| `swayFrom` | image-height fraction where sway starts |
| `swayAmount` | sway size, image-width fraction |
| `drive` | `level` (breathing from the signal level) or `none` |
| `colour` | `asset` (own colours, creative mode only) or `palette` |
| `x`, `y` | centre of the layer, frame fractions |
| `size` | height of the drawn image, frame-height fraction |
| `cols`, `rows` | mesh density |

Validation: `bones` is a string of at most 600 characters; numeric params clamp; enums fall back to defaults.

## Bone

Parsed from `bones`: entries separated by `;`, each `name x0 y0 x1 y1 radius parent`.

| Field | Rule |
| --- | --- |
| `name` | 1–16 of `a-z 0-9 -`, unique |
| `x0 y0 x1 y1` | numbers, image fractions (may lie slightly outside 0–1) |
| `radius` | number > 0, image fraction |
| `parent` | `-`, or the name of a bone listed earlier |
| slot | its position in the list, 0–7; entries after the eighth are ignored |

An entry that breaks a rule is skipped (and its children, whose parent no longer exists). With no valid bones the
image is drawn undistorted.

## Mesh

- A grid of `cols × rows` points over the image, in image fractions; each cell is two triangles.
- Each point's weights (one per valid bone, plus the rest weight 0.05) depend only on the bones string, so they are
  computed once per distinct (bones, cols, rows) and cached; positions are recomputed per frame from the pose.
- A point's drawn position = (weighted blend of its position under each bone's chained transform and the rest
  position) + sway offset, then placed by `x`, `y`, `size`.

## Image asset

- The host's decoded bitmap from `drawContext.assets[asset]` (spec 022), with `width` and `height`.
- Missing or zero-sized: the layer draws nothing (no error).

## Frame independence

Positions are a closed form of the frame's time, its bound values and the layer params: no state carries between
frames, so any frame renders alone (spec FR-011, SC-003).
