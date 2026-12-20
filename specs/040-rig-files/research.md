# Research: Vector characters from rig files

Decisions for spec 040. Evidence: `research/040-vector-rig/` (2026-12-20), the current `rig` primitive
(`src/primitives/registry.ts`), image assets (spec 022, `src/assets.ts`), the budget gate (`verify/core.ts`).

## R1 — How a spec declares a rig file

- **Decision**: a second asset kind in the existing `assets` map: `"clover": { "kind": "rig", "sha256": "…" }`.
  An entry without `kind` (or `kind: "image"`) is an image and still needs `width` and `height`; a rig entry has no
  size. Ids, the digest rule and the 32-asset cap are shared.
- **Rationale**: one place for everything a host must supply and pin; the maintainer chose "declared like images".
- **Alternatives**: inline rig data in the spec (rejected: specs stay small and param-only; a 30 KB path blob in
  every layer would break the param rules); a separate `rigs` map (rejected: a second list of the same kind of thing).

## R2 — How a host supplies it

- **Decision**: the host passes the parsed rig in the same `assets` record it passes bitmaps in
  (`DrawContext.assets[id]`). The library exports a pure `sanitizeRig(raw)` → `{ rig, problems }`; `draw` calls it
  itself (memoised by object identity), so an unsanitised object is still safe. The CLI reads `<id>.json` from the
  spec's folder or `--assets`, checks the file's sha256, parses JSON (file at most 64 KiB) and passes the object.
- **Rationale**: `draw` never reads files (Principle III); the digest pins exact bytes (Principle IV); sanitising
  inside `draw` keeps the interpreter safe for callers that skip the validator, as roles do today.
- **Alternatives**: `draw` parses JSON text (rejected: callers would pass strings of unbounded size); a
  registry-level loader hook (rejected: new kind of extension point).

## R3 — How a layer names it

- **Decision**: a new string param on `rig`: `rigAsset` (max 16 characters, default `""`). Non-empty, it names a
  declared rig asset and overrides `rig`. The `rig` enum is unchanged.
- **Rationale**: asset ids are open-ended and cannot be enum values; it mirrors `image`'s `asset` param; existing
  specs keep rendering because the default is empty.
- **Validator**: a `rigAsset` that is not a declared rig asset drops the layer with a report, as an `image` naming
  an undeclared asset does. A raw (unvalidated) spec draws nothing for that layer.

## R4 — Shared controls and the `pose` enum

- **Decision**: new number params, used only with a rig file: `armR`, `foreR`, `handR`, `armL`, `foreL`, `handL`
  (−180…180°), `lean` (−30…30°), `legR`, `legL` (−60…60°), `breathe` (0…0.1) and `sway` (0…2, default 1). The head
  reuses `headAngle`. `pose` keeps working: each pose value gives preset angles for the arm controls
  (contracts/rig-file.md, "Pose presets"), and the number params add to them.
- **Rationale**: the presets let a model write `"pose": "wave"` on any character; the numbers, driven by `bind`
  (`osc`, `amplitude`, `beat`…), give free motion. One set of names for every character is what makes motion
  shared (User Story 2).
- **Alternatives**: one free-form `controls` string (rejected: no bounds per value, not bindable); per-rig control
  names (rejected: motion would not transfer between characters).

## R5 — Mouth and eyes

- **Decision**: the mouth value is computed exactly as the built-in rigs do (`mouthOpen`, plus the frame amplitude
  when `drive` is `amplitude`, clamped 0…1). Mouth slot states: `closed` below 0.12, `open` below 0.5, `wide` from
  0.5; a missing state falls back to the next smaller one. Eyes use the built-in rigs' seeded blink and `eyeOpen`:
  `closed` when the effective openness is below 0.5, else `open`.
- **Rationale**: the same inputs drive every rig the same way; three discrete mouths were enough in the research
  rigs. A `viseme` bind on `mouthOpen` works unchanged.

## R6 — Sway and breathing

- **Decision**: a bone may carry `sway: { deg, period, phase }` (period default 3 s); its extra angle is
  `deg · sin(2π·t/period + phase) · sway` (the layer param). A bone with `stretch: true` scales vertically by
  `1 + breathe` about its pivot.
- **Rationale**: closed forms of time (Principle I), as in the research engine; any frame renders alone.

## R7 — Drawing

- **Decision**: each part's path is built once per sanitised rig (`Path2D` from its `d`, cached in a WeakMap keyed
  by the rig). Per frame: compute each bone's world transform (parents first), then for each part in draw order
  `setTransform`, `fill`, `stroke`. An outline group draws all its parts' outlines (stroke at twice the line width)
  first, then all their fills, at the group's first draw position. Stroke colour is the rig's `ink` colour.
- **Rationale**: about 3 counted operations per part; the research engine measured 66 operations and 1.8 ms for a
  44-part character at 1920 × 1080.

## R8 — Caps

- **Decision**: 32 bones; 256 parts; 4,000 characters of path data per part and 32,000 in all; 16 colours; file
  64 KiB; numbers bounded by the design box (16…4,096 units). Entries past a cap are ignored and reported.
- **Rationale**: worst case about 256 × 4 + bones ≈ 1,100 counted operations, well under 3,000; path length bounds
  fill time. A generated cap-sized rig is a budget-gate case, so the caps are measured, not assumed.

## R9 — Path syntax and failures

- **Decision**: `sanitizeRig` checks each `d` with a small pure tokenizer for the SVG path grammar (commands
  `MmLlHhVvCcSsQqTtAaZz`, numbers, the arc flag rules, first command a move). A path that fails is skipped and
  reported. Only checked paths reach `Path2D`.
- **Rationale**: whether a bad path is skipped must not depend on the rasteriser's parser; the decision is made in
  library code, the same on every machine.

## R10 — Colours (Principle III amendment)

- **Decision**: each rig colour is `{ "hex": "#rrggbb", "role": "<role>" }` with role one of `bg`, `fg`, `accent`,
  `fg2` or a spec role name. Creative mode: the hex (amended exception, decided 2026-12-20). Otherwise, and in pixel
  mode: the role's palette colour (a spec role name not declared falls back to `fg`).
- **Rationale**: swapping the rig swaps the look; palette mode stays legible (fills `bg`, ink `fg` reads as line
  art, as the research palette render showed).

## R12 — Several characters, facing and turns

- **Decision**: a boolean `flip` param on `rig` (default false) mirrors the whole layer about `x` with one
  `scale(-1, 1)` before drawing; it applies to built-in rigs too (default off keeps their frames). Several
  characters are several layers; turns use sequence clips with per-layer `drive`.
- **Rationale**: facing is the one thing a dialogue cannot do today; mirroring the layer keeps controls in the
  character's frame, so presets and binds transfer. Clips already give turn-taking without a new signal.
- **Alternatives**: a `facing` enum per rig (rejected: one boolean says the same); a per-layer speech window
  (deferred: clips work; revisit if they prove clumsy); cross-layer attachments (out of scope, Issue #254).

## R11 — Versioning, references, docs

- **Decision**: vocabulary 33 → 34 with a `golden/CHANGES.md` row; new reference cases `rig:file-rabbit@quiet|mid|loud`,
  `rig:file-robot@quiet|mid|loud`, `rig:file-palette@mid`, `rig:file-dialogue@mid` (two characters, one
mirrored), `rig:host-flip@mid` (a mirrored built-in), supplied through `goldenAssets` like the image cases. The
  `host`, `bot`, `cel` hashes must not move. Constitution 6.6.0 → 6.7.0 (MINOR: the Principle III exception, the
  Principle IV rig-asset rule, the renderer's rig files in the baseline). Docs: a `docs/rig-files.md` guide; the
  registry descriptions name `rigAsset`; a `rigFileSchema()` JSON Schema export for model prompts.
- **Example characters**: two originals, a rabbit and a robot, rewritten from the research rigs into format v1. No
  recognisable existing character.
