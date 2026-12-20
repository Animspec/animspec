# Research: Puppet mesh plugin

Decisions for spec 038, each with its reason and the alternatives considered. Facts about animspec are cited from
this repository (1.0.0).

## R1. Where the code lives and how it is packaged

- **Decision**: repository `Animspec/puppet` (private while it is built; public before hosts use it), npm package
  `@animspec/puppet`, ESM, TypeScript built to `dist/`, Apache-2.0. The package's default export is the plugin
  object `{ id: "puppet", version, licence: "Apache-2.0", primitives: [mesh] }`, which is what
  `animspec render --plugin` and `animspec verify-plugin` load (`cli/render.ts:112`, `cli/verify-plugin.ts:3`).
  `animspec` (>= 1.0.0 < 2) is a peer dependency.
- **Rationale**: the roadmap keeps puppet out of core (entry 038 Scope (out)); the plugin slot loads a module's
  default export.
- **Alternatives**: a folder in the animspec repository (blurs "out of core", and the CI guard and release would need
  to know about it); `animspec-skills` (private, so not publishable).

## R2. Which canvas the plugin uses for off-screen work

- **Decision**: resolve `@napi-rs/canvas` through the installed `animspec` package (`createRequire` anchored at
  `animspec`), so the plugin uses the exact canvas build animspec draws with (animspec pins `@napi-rs/canvas`
  1.0.11 in `package.json`).
- **Rationale**: the constitution requires the `@napi-rs/canvas` software rasteriser (Principle III), and an
  off-screen canvas from a second copy of the library may not draw onto the host's context.
- **Alternatives**: a direct dependency on `@napi-rs/canvas` (risks two copies and versions); asking animspec to
  export a canvas factory or `paletteMapped` (a core change, outside this feature).

## R3. Colour: creative mode versus palette mode

- **Decision**: a `colour` param like the core `image` primitive (`asset` | `palette`, default `asset`). The art's
  own colours are used only for `colour: asset` in creative mode; the warp is then drawn straight onto the frame.
  Otherwise the mesh is warped onto an off-screen canvas sized to the layer's bounds, every pixel is mapped to the
  nearest palette colour (bg, fg, accent and declared roles, as `paletteMapped` does in
  `src/primitives/registry.ts:334`), alpha is thresholded at one half, and the result is drawn onto the frame once.
- **Rationale**: the palette check renders outside creative mode and allows only blends on the
  background–foreground–accent (or role) triangle (`verify/core.ts:163–200`). Warping a palette-mapped image would
  blend neighbouring role colours at triangle edges and fail it; mapping after the warp gives exact palette pixels.
  It mirrors the constitution's single colour exception for images (Principle III).
- **Alternatives**: palette-map the source and warp with nearest sampling (clip antialiasing still blends two
  roles at shared edges); always palette (loses the point of painted art in creative mode).
- **Amendment (2026-12-20, from implementation; [puppet spec 001](https://github.com/Animspec/puppet/blob/main/docs/specs/001-raster.md))**: with the software rasteriser of R4's
  amendment, the rejected alternative becomes the design. The source is mapped to the palette once per palette
  (cached) with alpha thresholded, then rasterised with nearest sampling; there are no anti-aliased clips, so no
  two colours blend and every pixel written is an exact palette colour at alpha 0 or 255. In creative mode the warp
  goes through the same buffer (bilinear sampling) rather than straight onto the frame. Both paths draw the buffer
  onto the frame once.

## R4. Seams between mesh cells

- **Decision**: each cell is split into two triangles; each triangle is drawn as a clipped affine image draw whose
  clip path is pushed outward by 0.75 px from its centroid, so neighbours overlap by a pixel and no background shows
  through. Smoothing is on for the art's own colours and off for the palette path.
- **Rationale**: exact edges leave hairline gaps from clip antialiasing; the 2026-12-14 prototype reported no
  visible seams with an overlap approach.
- **Alternatives**: one draw per cell with a projective transform (the 2D canvas has none); rasterising the mesh by
  hand per pixel (slow in JavaScript at 1080p).
- **Amendment (2026-12-20, from implementation; [puppet spec 001](https://github.com/Animspec/puppet/blob/main/docs/specs/001-raster.md))**: superseded. Skia anti-aliases each clip on
  its own, so where edges meet, and where hard bends fold the mesh, pixels stay partly covered (conflation; Canvas
  2D cannot turn clip anti-aliasing off). Edge growth along each normal plus a second pass over folds left 57 dark
  pixels in the 180-frame seam test on macOS and 2,858 on Linux, at most 7 of 255 levels off, and macOS and Linux
  drew different pixels. The mesh is now filled by the plugin's own rasteriser in plain JavaScript: fixed-point
  edge functions with an ownership rule for shared edges (each pixel centre belongs to exactly one triangle, folds
  included), bilinear or nearest sampling in premultiplied alpha, source-over in mesh order, into a buffer covering
  the mesh's bounding box, drawn onto the frame once. Measured: 0 seams, frames byte-identical on macOS and Linux,
  1 counted operation per frame on both paths; on a GitHub Actions runner the densest mesh takes 24.6 ms (creative)
  and 15.2 ms (palette), the verifier's budget 34 ms. The hand rasteriser proved fast enough; the cost is wide art
  at full 1080p height in creative mode (about 27 ms on a laptop). The mesh's outer edge is not smoothed, so art
  needs a transparent margin.

## R5. Bone weights and transforms

- **Decision**: for each mesh point, the weight of bone *i* is `exp(-(d_i / r_i)^2)`, where `d_i` is the distance to
  the bone segment and `r_i` its radius (image fractions); a fixed rest weight of 0.05 keeps far points in place.
  Weights are normalised. A bone's transform is its parent's transform, then a rotation by `r_i` degrees about the
  bone's start, then a stretch along the bone's axis by `1 + s_i`. The point moves to the weighted blend of its
  positions under each bone's transform and the identity (rest).
- **Rationale**: matches Issue #250 ("gaussian on the radius, with a small rest weight"); linear blend skinning is
  cheap and closed-form.
- **Alternatives**: dual-quaternion skinning (better volume at large bends, more code; not needed for small moves).

## R6. Sway

- **Decision**: the horizontal offset of a point below `swayFrom` (an image-height fraction) is
  `swayAmount × k² × (sin(2π·sway·t) + 0.5·sin(2π·sway2·t + 1))`, where `k` is the point's depth below `swayFrom`
  as a fraction of the remaining height and `t` the frame time in seconds. `sway` and `sway2` are frequencies in Hz
  (0 turns a component off); `swayAmount` is a fraction of the image width and is bindable.
- **Rationale**: a closed form of time and bound values, so any frame renders on its own (spec FR-011, SC-003).
- **Alternatives**: a damped spring (state across frames; deferred to #255 and its own frame-independence test).

## R7. Reacting to the signal by default

- **Decision**: a `drive` param (`level` | `none`, default `level`) adds a small breathing stretch along the first
  bone from the signal level (as the core `image` primitive's `drive` pulses its size).
- **Rationale**: the verifier's reactivity check renders the default layer at different signal levels and requires
  the output to change (`verify/core.ts`, reactivity). Binds are not part of the default layer.
- **Alternatives**: a non-zero default sway (reacts to time, not to the signal, so the check would fail).

## R8. Budget

- **Decision**: `cols` 2–32 and `rows` 2–44, defaults 16 and 28. The densest mesh is 31 × 43 × 2 = 2,666 triangles,
  one counted image draw each on the main context in creative mode; the palette path makes one counted draw in
  total. Both stay within 3,000 counted operations. (Since the R4 amendment, both paths make 1 counted draw.)
- **Rationale**: the budget counts `drawImage`, fills, strokes and text on the main context, not clips
  (`verify/core.ts:204–208`), at most 3,000 per primitive at 1920 × 1080; the default layer is measured.
- **Risk**: the 50 ms ceiling on the palette path (off-screen warp plus per-pixel mapping at 1080p). Measured in
  tasks; if it is exceeded, cache the mapping per (asset, palette) and map only the bounding box.
- **Amendment (2026-12-20, from implementation)**: the time is per triangle (clip, transform, image draw, about
  0.013 ms each on a laptop) plus, on the palette path, per pixel; a GitHub Actions runner is about 2.5 times
  slower. At 16 × 28 and 32 × 44 the plugin verifier's budget measured 65 ms and the densest mesh 67 ms there.
  The bounds became `cols` 2–24 and `rows` 2–33, defaults 12 and 20 (densest 23 × 32 × 2 = 1,472 triangles), with
  palette mapping on 32-bit words and the source mapped once per palette (cached). On the runner: verifier budget
  40 ms, densest mesh 45 ms (creative) and 47 ms (palette). Pattern fills instead of clips were measured slower.

## R9. Pixel mode

- **Decision**: in pixel mode, place the layer on whole pixels and take the palette path's nearest sampling for the
  art's own colours too, as `image` does (spec 026). No other pixel-mode promise.
- **Rationale**: consistent with the core `image` primitive; the spec left it to the plan.

## R10. Testing in the plugin repository

- **Decision**: Node 22, `tsx` scripts and `node:test`, no test framework, matching animspec's offline style. The
  plugin's `npm run verify` runs: type check, `verifyPlugin` (all five checks), a repeat-render hash test, a
  range-render test (frames 100–120 alone versus a full render), a seam probe and malformed-input tests.
- **Rationale**: the constitution's "one offline verify command" applies to animspec; the plugin follows the same
  discipline in its own repository.
- **Alternatives**: vitest or jest (an extra dependency for no gain here).

## R11. The in-core documentation

- **Decision**: extend `docs/user-guide.md` "Plugins" (line 397) with a short "What `draw` receives" part: the sixth
  argument is the draw context (`DrawContext`), with `assets` (decoded bitmaps by asset id, possibly absent),
  `creative`, `layerSeed`, `pixel` and `profile`, and a five-line example that reads an asset and returns when it is
  missing.
- **Rationale**: the spec's only animspec change (FR-016); `user-guide.md` is hand-written, so `site:check` is
  unaffected.
