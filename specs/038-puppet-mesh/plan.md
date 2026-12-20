# Implementation Plan: Puppet mesh plugin

**Branch**: `038-puppet-mesh` | **Date**: 2026-12-20 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/038-puppet-mesh/spec.md`

## Summary

A plugin-tier primitive `ext:puppet/mesh`, in its own repository (`Animspec/puppet`, npm `@animspec/puppet`),
that bends one declared image asset with up to eight bones on a grid mesh, plus closed-form cloth sway. Points move
by linear blend skinning with gaussian weights and a rest weight; the mesh's triangles are filled by the plugin's
own software rasteriser into a buffer drawn onto the frame once, so no seams show and every machine draws the same
pixels (research R4, amended). In creative mode the art keeps its own colours; otherwise it is mapped to palette
colours before rasterising, so the palette check holds. Everything is a closed form of the frame, so any frame renders alone. The only change in
animspec is a documentation bullet on what plugins receive in the sixth draw argument.

## Technical Context

**Language/Version**: TypeScript 5 on Node 22 (ESM), as animspec

**Primary Dependencies**: `animspec` >= 1.0.0 < 2 (peer: `registerPlugin`, types, `animspec/verify`, CLI);
`@napi-rs/canvas` 1.0.11 resolved through `animspec` (research R2)

**Storage**: N/A (fixtures in the repository: a test image with its sha256, specs, a signal track)

**Testing**: `node:test` with `tsx`; `animspec verify-plugin`; hash, range-render, seam and malformed-input tests
(research R10)

**Target Platform**: Node 22 on macOS arm64 and Linux x64 (the hosts animspec supports); byte-identical within one
machine type, outside animspec's cross-machine reference sets

**Project Type**: library (an animspec plugin package)

**Performance Goals**: within the verifier's budget at 1920 × 1080: at most 3,000 counted operations and 50 ms for
the default layer

**Constraints**: pure draw (no file, network, clock or ambient randomness); palette colours outside creative mode;
`@napi-rs/canvas` only; any frame renders alone

**Scale/Scope**: one primitive, about 300–500 lines; up to 8 bones; meshes up to 24 × 33 (amended from 32 × 44, research R8)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | How this feature complies | Status |
| --- | --- | --- |
| I. Determinism | Plugin output is outside the reference sets by design and is "proven" by `verifyPlugin`, which runs the determinism check; every frame is a closed form of time and bound values | Pass |
| II. Registry is the single source of truth | Nothing is added to the core registry; the primitive lives in the `external` tier under `ext:puppet/` and is never offered by `select` | Pass |
| III. Pure, palette-only, CPU-only | Draw is pure; outside creative mode every pixel is mapped to a palette colour; the art's own colours only for `colour: asset` in creative mode, mirroring the `image` exception; `@napi-rs/canvas` only | Pass |
| IV. Specs are untrusted input | Every param has bounds; `bones` is length-capped and parsed defensively; bad entries are skipped; nothing throws | Pass |
| V. Saved specs keep rendering | Specs pin the plugin's exact version; the plugin follows semantic versioning (contracts/plugin-module.md) | Pass |
| VI. One offline verify command | animspec's `npm run verify` is unchanged; the plugin repository has its own offline `npm run verify` | Pass |
| VII. Explicit boundaries | No animspec code, public type or dependency changes; image warping stays out of core (roadmap 038 Scope (out)); the one animspec change is documentation | Pass |

Re-check after Phase 1: unchanged. The design adds no core change, and the palette path (research R3) is what keeps
Principle III's palette check satisfied.

## Project Structure

### Documentation (this feature)

```text
specs/038-puppet-mesh/
├── spec.md
├── plan.md               # this file
├── research.md           # decisions R1–R11
├── data-model.md         # layer, bone, mesh, asset
├── quickstart.md         # validation steps
├── contracts/
│   ├── mesh-params.md    # the primitive's param schema
│   ├── plugin-module.md  # the package's default export, spec usage, versioning
│   └── plugin-docs.md    # the animspec documentation change
├── checklists/requirements.md
├── roadmap-reviews/brief-20261220.md
└── tasks.md              # next: /speckit-tasks
```

### Source code

In `Animspec/puppet` (new repository):

```text
src/
├── index.ts          # default export: the plugin object
├── mesh.ts           # the PrimitiveDef: params and draw
├── bones.ts          # parse and validate the bones string
├── skin.ts           # weights (cached) and per-frame point positions
├── sway.ts           # closed-form sway offset
├── raster.ts         # software triangle rasteriser (research R4, amended)
├── palette.ts        # palette mapping of the source
├── draw.ts           # rasterise into a buffer, draw it once
└── canvas.ts         # @napi-rs/canvas resolved through animspec
fixtures/             # test image + sha256, specs, signal track
scripts/verify.ts     # repeat-render, range-render, seam, budget and malformed-input checks
test/                 # node:test unit tests (bones parsing, weights, sway)
package.json  tsconfig.json  LICENSE  README.md
```

In animspec (this repository): `docs/user-guide.md` "Plugins" gains one bullet (contracts/plugin-docs.md).

**Structure Decision**: a single library package in its own repository, split by concern so bones parsing, skinning
and drawing are tested separately; animspec changes only its documentation.

## Complexity Tracking

No constitution violations to justify.
