# Contract: spec and layer changes

## Spec `assets`

```json
"assets": {
  "clover": { "kind": "rig", "sha256": "<64 hex>" },
  "main":   { "sha256": "<64 hex>", "width": 768, "height": 1376 }
}
```

## `rig` layer: new params (all optional; ignored when `rigAsset` is empty)

| Param | Type | Bounds | Default | Meaning |
|---|---|---|---|---|
| `rigAsset` | string | ≤ 16 chars | `""` | id of a declared rig asset; overrides `rig` |
| `armR`, `foreR`, `handR`, `armL`, `foreL`, `handL` | number | −180…180 | 0 | degrees added to the pose preset |
| `lean` | number | −30…30 | 0 | torso lean, degrees |
| `legR`, `legL` | number | −60…60 | 0 | leg swing, degrees |
| `breathe` | number | 0…0.1 | 0 | vertical stretch of `stretch` bones |
| `sway` | number | 0…2 | 1 | multiplier on each bone's own sway |
| `flip` | boolean | — | false | mirror left to right about `x`; applies to built-in rigs too |

Existing params keep their meaning: `headAngle` drives the `head` control; `mouthOpen`, `drive`, `eyeOpen`, `pose`,
`x`, `y`, `scale` apply to rig files as described in research.md R3–R5. All new number params are bindable.

`rigAsset`-only params are ignored by the built-in rigs; `flip` is the one new param they read.

## Two characters (dialogue)

```json
"sequence": [
  { "from": 0,  "to": 60,  "layers": [
    { "type": "rig", "rigAsset": "rabbit", "x": 0.3, "drive": "amplitude" },
    { "type": "rig", "rigAsset": "robot",  "x": 0.7, "flip": true, "drive": "none" } ] },
  { "from": 60, "to": 120, "layers": [
    { "type": "rig", "rigAsset": "rabbit", "x": 0.3, "drive": "none" },
    { "type": "rig", "rigAsset": "robot",  "x": 0.7, "flip": true, "drive": "amplitude" } ] }
]
```

A cut behaves like a film edit: inside a clip, time starts at the clip's frame 0 and oscillator phases are seeded
per clip and per layer, so a bound gesture may jump at the cut. Each clip still renders alone. A continuous two-shot
with turn-taking would need a per-layer speaking window (deferred; see the spec's Out of scope).

## Library surface (additions)

- `sanitizeRig(raw: unknown): { rig: RigFile | null; problems: string[] }` and the `RigFile` type.
- `rigFileSchema(): object`, the JSON Schema of format 1, for model prompts.
- `AssetRecord` gains the rig kind; `DrawContext.assets` values may be a rig object.

## Command-line renderer

For each declared asset of kind `rig`: read `<id>.json` from `--assets` or the spec's folder, check its sha256
(exit code and message as for a PNG asset), reject files over 64 KiB, parse JSON (a parse failure is an asset error),
pass the object. The manifest lists rig assets with their digests as it lists images.
