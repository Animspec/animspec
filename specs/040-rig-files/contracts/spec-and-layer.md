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

Motion is closed-form, so a character continues smoothly across the cut: the same params give the same pose at
the same time in either clip.

## Library surface (additions)

- `sanitizeRig(raw: unknown): { rig: RigFile | null; problems: string[] }` and the `RigFile` type.
- `rigFileSchema(): object`, the JSON Schema of format 1, for model prompts.
- `AssetRecord` gains the rig kind; `DrawContext.assets` values may be a rig object.

## Command-line renderer

For each declared asset of kind `rig`: read `<id>.json` from `--assets` or the spec's folder, check its sha256
(exit code and message as for a PNG asset), reject files over 64 KiB, parse JSON (a parse failure is an asset error),
pass the object. The manifest lists rig assets with their digests as it lists images.
