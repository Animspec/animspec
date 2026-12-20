# Implementation Plan: Vector characters from rig files

**Branch**: `040-rig-files` | **Date**: 2026-12-20 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/040-rig-files/spec.md`

## Summary

The core `rig` primitive gains rig files: a character as data (rest-pose SVG path parts on pivot bones, shared
controls, eye and mouth slots, outline groups, colours with palette roles). A spec declares a rig file as an asset
of kind `rig` with its sha256; the host supplies it parsed; a layer names it with the new `rigAsset` param. Motion
(pose presets plus bindable control angles, talking, blinking, sway, breathing) is a closed form of time and the
signal. A `flip` param mirrors any rig so two characters can face each other; several characters are several
layers, taking turns through clips. `sanitizeRig` validates with caps and never throws. Built-in `host`, `bot`, `cel` are unchanged. Design
decisions: [research.md](research.md); format and failure table: [contracts/rig-file.md](contracts/rig-file.md).

## Technical Context

**Language/Version**: TypeScript (strict), Node.js 22, ES modules

**Primary Dependencies**: `@napi-rs/canvas` 1.0.11 (pinned; `Path2D` from SVG path data, already used by the
research engine). No new dependency.

**Storage**: rig files are JSON next to the spec, read only by the host (CLI); never by `draw`

**Testing**: `npm run verify` (tsc, vetting gates, reference hashes arm64/x64, spec-validator checks, CLI checks)

**Target Platform**: arm64 and x64, `@napi-rs/canvas` software rasteriser

**Project Type**: library + CLI

**Performance Goals**: a rig at every cap ≤ 3,000 counted operations and ≤ 50 ms per frame at 1920 × 1080;
expected ≈ 1,100 operations worst case, ≈ 70 for the example characters

**Constraints**: determinism (byte-identical per processor type, cross-type ≤ 8/255); palette roles outside creative
mode; no file access in `draw`; existing reference frames unchanged

**Scale/Scope**: format 1 caps: 32 bones, 256 parts, 32,000 path characters, 16 colours, 64 KiB file

## Constitution Check

*Gate before Phase 0 and re-checked after Phase 1.*

| Principle | Check | Result |
|---|---|---|
| I Determinism | Motion is closed-form (R4–R6); path checks are library code (R9); `Path2D` cache keyed by rig identity holds no frame state; blink reuses the seeded built-in blink | Pass |
| II Registry | New params declared with type, bounds, default in the `rig` entry; prompt, schema, validator stay generated; no new primitive (a rig file is a new value of an existing primitive's input, not a new kind of drawing) | Pass |
| III Pure, palette-only, CPU-only | `draw` reads only `DrawContext.assets`; CPU rasteriser; palette roles outside creative mode. **Creative-mode rig colours need the exception extended** | Pass with amendment (boundary change 1, maintainer decision 2026-12-20) |
| IV Untrusted input | Rig asset declared by id + sha256, never by path or URL; `sanitizeRig` caps and skips, never executes; validator drops layers naming undeclared rig assets and reports them | Pass with amendment (boundary change 2: Principle IV names rig assets beside bitmaps) |
| V Saved specs | `rigAsset` defaults to empty; built-in hashes must not move; vocabulary 33 → 34 recorded | Pass |
| VI One verify | New reference cases, budget case at caps, malformed-rig set, CLI rig-asset check all inside `npm run verify`, offline | Pass |
| VII Boundaries | Spec has the six entries and names three boundary changes; constitution amended in the same PR (6.6.0 → 6.7.0, MINOR) | Pass |

No unjustified violation. Post-design re-check: unchanged (the design adds no responsibility beyond the spec's
in-scope list; `sanitizeRig` and `rigFileSchema` fall under "Validation" and "The format").

## Project Structure

### Documentation (this feature)

```text
specs/040-rig-files/
├── spec.md
├── plan.md            # this file
├── research.md        # R1–R11 decisions
├── data-model.md      # asset record, rig file, bone, part, colour
├── quickstart.md      # end-to-end checks
├── contracts/
│   ├── rig-file.md        # format 1, example, pose presets, failure table
│   └── spec-and-layer.md  # assets, layer params, library and CLI surface
└── checklists/requirements.md
```

### Source Code (repository root)

```text
src/
├── rigFile.ts              # NEW: sanitizeRig, path tokenizer, rigFileSchema, world transforms, drawRigFile
├── assets.ts               # asset kind "rig" in sanitizeAssets / checkAssets
├── primitives/registry.ts  # rig entry: new params, rigAsset branch in draw; VOCABULARY_VERSION 34
├── specValidator.ts        # drop rig layers naming undeclared rig assets
├── types.ts                # DrawContext.assets value type
└── index.ts                # export sanitizeRig, RigFile, rigFileSchema
cli/render.ts               # load <id>.json rig assets, digest check, 64 KiB cap
examples/rigs/              # rabbit.json, robot.json (+ specs) — original characters
scripts/fixtures/rigs/      # malformed set (≥ 10) and generated cap-sized rig
scripts/lib/goldenHashes.ts # goldenAssets supplies the example rigs
scripts/verify-*.ts         # rig-file checks (validator, determinism, CLI, gates)
golden/arm64, golden/x64    # new rig:file-* cases; golden/CHANGES.md row
docs/rig-files.md           # author and model guide; user guide link
.specify/memory/constitution.md  # 6.7.0 amendment
```

**Structure Decision**: single library + CLI, as the repository is today. The rig-file engine is one new module
called from the existing `rig` entry, so the registry keeps one entry per primitive.

## Complexity Tracking

| Item | Why needed | Simpler alternative rejected because |
|---|---|---|
| Constitution amendment (III, IV, baseline) | Rig colours in creative mode and rig assets are new rules | Roles-only colours (no amendment) were offered and declined by the maintainer: swapping a rig file must swap its look |
| Own path tokenizer | Skipping a bad path must not depend on the rasteriser's parser | Relying on `Path2D` errors would tie a validation result to the native library |
