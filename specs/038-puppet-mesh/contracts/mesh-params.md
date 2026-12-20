# Contract: `ext:puppet/mesh` params

The primitive's param schema, as registered through `registerPlugin` (spec 024). Every param is a number, enum or
string with bounds and a default (`paramSpecProblems` in `src/primitives/registry.ts` checks the shape at
registration). Numeric params are bindable (spec 013). Category: `sprite` (the closest existing category; `Category` has no character value).

| Param | Type | Bounds | Default | Does |
| --- | --- | --- | --- | --- |
| `asset` | string | maxLen 16 | `main` | id of a declared image asset |
| `bones` | string | maxLen 600 | `spine 0.5 0.95 0.5 0.45 0.3 -;head 0.5 0.45 0.5 0.05 0.22 spine` | bones split by `;`: `name x0 y0 x1 y1 radius parent` in image fractions, `-` for no parent |
| `r0`..`r7` | number | -180..180 | 0 | rotation of bone slot 0–7, degrees |
| `s0`..`s7` | number | -0.5..1 | 0 | stretch of bone slot 0–7 along its axis |
| `sway` | number | 0..4 | 0 | first sway frequency, Hz (0 off) |
| `sway2` | number | 0..4 | 0 | second sway frequency, Hz (0 off) |
| `swayFrom` | number | 0..1 | 0.6 | image-height fraction where sway starts |
| `swayAmount` | number | 0..0.2 | 0.02 | sway size, image-width fraction |
| `drive` | enum | `level`, `none` | `level` | level: a small breathing stretch from the signal level |
| `colour` | enum | `asset`, `palette` | `asset` | asset: the art's own colours (creative mode only); palette: mapped to palette colours |
| `x` | number | -0.5..1.5 | 0.5 | horizontal centre, frame-width fraction |
| `y` | number | -0.5..1.5 | 0.5 | vertical centre, frame-height fraction |
| `size` | number | 0.05..2 | 0.9 | drawn height, frame-height fraction |
| `cols` | number | 2..24 | 12 | mesh columns |
| `rows` | number | 2..33 | 20 | mesh rows |

## Behaviour guarantees

- Same spec, signal and seed: byte-identical output on one machine (plugin output is outside animspec's
  cross-machine reference sets).
- Output for a frame depends only on that frame's time, its bound values and the params.
- A missing asset or invalid bones never throws: the layer draws nothing, or draws the image undistorted.
- Outside `colour: asset` with creative mode, every drawn pixel is a palette colour (alpha thresholded).
- 1 counted drawing operation per frame on both paths (the mesh is rasterised into a buffer drawn once; research
  R4, amended).

Amended 2026-12-20: `cols` and `rows` were 2..32 (default 16) and 2..44 (default 28). Measured on a GitHub
Actions runner, the default layer took 65 ms and the densest mesh 67 ms against the 50 ms budget; see research R8.
