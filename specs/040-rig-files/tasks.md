# Tasks: Vector characters from rig files

**Input**: Design documents from `specs/040-rig-files/`
**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md),
[contracts/rig-file.md](contracts/rig-file.md), [contracts/spec-and-layer.md](contracts/spec-and-layer.md),
[quickstart.md](quickstart.md)

**Tests**: requested by the spec (SC-001 to SC-007 are checks). They live in the existing verify scripts; no new test
runner (Principle VI).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (a different file, no dependency on an unfinished task).
- **[Story]**: US1 (a model draws its own character), US2 (bodies share motion), US3 (safe and in budget),
  US4 (palette mode and built-ins unchanged), US5 (two characters share a scene).

---

## Phase 1: Setup

- [X] T001 Record the baseline on `040-rig-files`: run `npm run verify` (must pass), then
  `git diff --stat golden/` (must be empty). Note every `rig@*` and `rig:*` key in `golden/arm64/hashes.json` and
  `golden/x64/hashes.json` so T041 can confirm none moved.
- [X] T002 Amend `.specify/memory/constitution.md` to 6.7.0 (MINOR), with its Sync Impact Report:
  - Principle III: add the exception "shapes of a declared, sha256-pinned rig asset keep the rig's own colours in
    creative mode; outside creative mode every rig colour resolves to its palette role";
  - Principle IV: a `rig` layer may name a declared rig asset; rig files, like bitmaps, are never named by path or
    URL and are supplied by the host, never read by `draw`;
  - Scope baseline, command-line renderer: "and the rig files (`<id>.json`) a spec declares, checked by sha256";
  - Scope baseline, validation: add `sanitizeRig`.

---

## Phase 2: Foundational (blocks every story)

- [X] T003 Create `src/rigFile.ts` with the format-1 types from data-model.md: `RigFile`, `RigColour`, `RigBone`,
  `RigPart`, `RigControl` (`armR`, `foreR`, `handR`, `armL`, `foreL`, `handL`, `head`, `lean`, `legR`, `legL`), and
  the cap constants `RIG_MAX_BONES = 32`, `RIG_MAX_PARTS = 256`, `RIG_MAX_PATH = 4000`, `RIG_MAX_PATH_TOTAL = 32000`,
  `RIG_MAX_COLOURS = 16`, `RIG_MAX_BYTES = 65536`, box sides 16…4,096.
- [X] T004 In `src/rigFile.ts`, write `checkPathData(d: string): boolean`, a pure tokenizer for SVG path data:
  commands `MmLlHhVvCcSsQqTtAaZz`, numbers with signs, decimals and exponents, implicit repeats, arc flags `0`/`1`,
  first command a move. No regular expression with backtracking over the whole string (research R9).
- [X] T005 In `src/rigFile.ts`, write `sanitizeRig(raw: unknown): { rig: RigFile | null; problems: string[] }` per
  the failure table in contracts/rig-file.md:
  - `format` must be 1; box sides clamped to 16…4,096; numbers clamped to their bounds;
  - colours: name matches `ROLE_NAME`, `hex` matches `#rgb`/`#rrggbb`, `role` is `bg`, `fg`, `accent`, `fg2` or a
    role name; at most 16;
  - bones: unique names, parent must be an earlier kept bone (else the bone and its descendants are skipped), each
    control used once (first wins), `rest` −180…180, `sway.deg` 0…45, `sway.period` 0.5…10 (default 3), `stretch`
    boolean; at most 32;
  - parts: kept bone, `checkPathData` passes, `d` ≤ 4,000 characters and the running total ≤ 32,000, `z`
    −1,000…1,000, `line` 0…32, slot `eyes` with state `open`/`closed` or slot `mouth` with `closed`/`open`/`wide`;
    at most 256; sorted by `z`, ties in file order;
  - never throws; every skip and clamp named in `problems`.
- [X] T006 In `src/rigFile.ts`, memoise `sanitizeRig` results and the parts' `Path2D` objects in `WeakMap`s keyed by
  the input object (research R2, R7). Resolve `Path2D` from `@napi-rs/canvas` as the rest of `src/` does.
- [X] T007 [P] In `src/assets.ts`, accept `{ kind: "rig", sha256 }` in `sanitizeAssets` (no width or height; other
  `kind` values dropped and reported); `AssetRecord` becomes an image/rig union; `checkAssets` is unchanged in
  behaviour (it checks bytes for every kind). Update `scripts/lib/goldenHashes.ts`'s `Spec` type to match.
- [X] T008 [P] In `src/types.ts`, widen `DrawContext.assets` values to `AssetImage | object` (a rig object), and keep
  the image primitive reading only image-shaped values.
- [X] T009 In `src/index.ts`, export `sanitizeRig`, `rigFileSchema` (T024) and the `RigFile` type.

**Checkpoint**: `npx tsc --noEmit` passes; `npm run verify` still passes with no hash change.

---

## Phase 3: User Story 1 — A model draws its own character and it acts (P1) 🎯 MVP

**Goal**: a declared rig file named by a `rig` layer draws, poses, blinks, talks, sways and breathes.
**Independent test**: quickstart step 1 with one character; two renders identical.

- [X] T010 [US1] In `src/primitives/registry.ts`, add to the `rig` entry the params from contracts/spec-and-layer.md:
  `rigAsset` (string, `maxLen: 16`, default `""`), `armR`, `foreR`, `handR`, `armL`, `foreL`, `handL` (−180…180,
  default 0), `lean` (−30…30), `legR`, `legL` (−60…60), `breathe` (0…0.1, default 0), `sway` (0…2, default 1). Update
  the `rig` param's `desc` (no longer "external rigs are a host plugin") and the entry's `description` to name rig
  files. Bump `VOCABULARY_VERSION` to 34.
- [X] T011 [US1] In `src/rigFile.ts`, write the per-frame pose: control angle = pose preset (contracts/rig-file.md
  table) + layer param; `head` = `headAngle`; bone angle = `rest` + control + sway
  (`deg · sin(2π·t/period + phase) · sway`); `stretch` bones scale vertically by `1 + breathe` about the pivot;
  world transforms parents first. Pure; time from the frame as the other primitives read it.
- [X] T012 [US1] In `src/rigFile.ts`, write `drawRigFile(ctx, d, f, l, p, x, rig)`:
  - placement: box height = `scale × frame height`, centred on `x`, bottom edge on `y`;
  - slots: mouth value as the built-in rigs compute it (`mouthOpen` + amplitude when `drive` is `amplitude`,
    clamped); state `closed` < 0.12, `open` < 0.5, else `wide`, falling back to the next smaller state present;
    eyes `closed` when the built-in blink × `eyeOpen` < 0.5;
  - per part in order: `setTransform`, `fill` (colour), `stroke` (ink, `line`); outline groups draw all outlines at
    twice the width, then all fills, at the group's first position;
  - restore the context's transform afterwards.
- [X] T013 [US1] In the `rig` entry's `draw`, when `rigAsset` is non-empty: take `x.assets?.[rigAsset]`, run
  `sanitizeRig` (memoised) and call `drawRigFile`; draw nothing when it is missing or invalid. When `rigAsset` is
  empty, the existing code path runs unchanged. Factor the built-in blink into a shared helper without changing
  its output.
- [X] T014 [US1] In `src/specValidator.ts`, next to the image check, drop a `rig` layer whose non-empty `rigAsset`
  is not a declared asset of kind `rig`, reporting `rig dropped (asset "<id>" is not a declared rig asset)`.
- [X] T015 [US1] Write the first original example, `examples/rigs/rabbit.json` (format 1), rewritten from
  `research/040-vector-rig/rigs/clover.json`: a ginger-and-cream rabbit, floppy ear (rest 38°, sway), scarf end
  sway, tail, eyes and three mouths, `stretch` on the torso. Plus `examples/rigs/rabbit-spec.json` with the binds
  from `research/040-vector-rig/clover.json` mapped to the new params.
- [X] T016 [US1] In `cli/render.ts`, load each declared rig asset: `<id>.json` from `--assets` or the spec's folder,
  reject over 64 KiB, check the sha256 (same exit code and message form as PNG assets), `JSON.parse` (a failure is
  an asset error), pass the object in `assets`. List rig assets with their digests in the manifest.
- [X] T017 [US1] In `scripts/verify-cli.ts`, add checks: the rabbit spec renders; a wrong digest exits with the
  asset code; a missing file and a file over 64 KiB fail with their messages.
- [X] T018 [US1] In `scripts/verify-determinism.ts`, render the rabbit for 120 frames twice (byte-identical) and
  frames 100–119 alone against the full render (SC-002, SC-003); check that across the 120 frames the arm's bone
  angle changes, at least one frame uses closed eyes and at least two mouth states appear (SC-001, rabbit half).

**Checkpoint**: the rabbit acts end to end from the CLI.

---

## Phase 4: User Story 2 — Different bodies share the same motion (P1)

**Goal**: a second character with different parts and bones plays the same spec.
**Independent test**: two specs differing only in `rigAsset` both move arm, head and mouth.

- [X] T019 [P] [US2] Write the second original example, `examples/rigs/robot.json`, rewritten from
  `research/040-vector-rig/rigs/tinker.json`: a teal robot with screen face, glowing eyes, LED mouth states,
  antenna sway, claws; no `legL`/`legR` mapping if it has no legs to test unmapped controls. Plus
  `examples/rigs/robot-spec.json`, identical to the rabbit spec except `rigAsset`.
- [X] T020 [US2] Extend T018's check in `scripts/verify-determinism.ts` to the robot (SC-001, robot half) and assert
  that setting `legR` on the robot changes no pixel when it maps no leg control (acceptance 2.2).
- [X] T021 [US2] Confirm the pose presets in contracts/rig-file.md on both characters (render each `pose` value at
  frame 0 to a scratch folder and look); correct the table in the contract and in `src/rigFile.ts` together if a
  value reads wrong.

---

## Phase 5: User Story 3 — Rig files are safe and stay within budget (P1)

**Goal**: malformed or oversized rigs never throw; a rig at every cap fits the budget.
**Independent test**: the malformed set renders; the cap rig passes the budget gate.

- [X] T022 [P] [US3] Create `scripts/fixtures/rigs/` with at least 10 malformed rigs, each with its expected
  problem text: not an object; `format: 2`; bone with a missing parent; parent listed after child; duplicate bone
  name; part on a missing bone; unparseable path; bad slot state; unknown colour name; 300 parts; a 5,000-character
  path; wrong field types.
- [X] T023 [US3] In `scripts/verify-spec-validator.ts`, run `sanitizeRig` on every fixture: no throw, the expected
  problem reported, the kept bones and parts as expected; add unit cases for `checkPathData` (valid arcs, implicit
  repeats, exponents; invalid: no initial move, bad flag, stray letters). Add the validator drop of T014 (undeclared
  and image-kind `rigAsset`).
- [X] T024 [P] [US3] In `src/rigFile.ts`, write `rigFileSchema()`: a JSON Schema (draft 2020-12) of format 1 with
  the caps from T003, generated from the same constants.
- [X] T025 [US3] Add a generated cap-sized rig (32 bones, 256 parts, 32,000 path characters, all groups and slots
  used) built by a deterministic function in `scripts/fixtures/rigs/capRig.ts`, and make it the `rig` primitive's
  budget case in `scripts/lib/gateKit.ts` (via `probeAssets`) so the budget gate measures it (SC-004). If it exceeds
  3,000 operations or 50 ms, lower the caps in T003 and the contracts together; never raise the budget.
- [X] T026 [US3] Check in `scripts/verify-gates.ts` that the purity gate still passes for `rig` with a rig asset
  (no file access in `draw`).

---

## Phase 6: User Story 4 — Palette mode and built-ins unchanged (P2)

**Goal**: palette mode passes the palette gate; `host`, `bot`, `cel` frames unchanged.
**Independent test**: palette gate on the rabbit; every existing `rig` hash matches.

- [X] T027 [US4] In `drawRigFile`, resolve colours by mode: creative → the colour's hex; otherwise, and in pixel
  mode → its role (`bg`, `fg`, `accent`, `fg2` via `secondTone`, or `p.roles[name]` falling back to `fg`).
- [X] T028 [US4] In `scripts/lib/goldenHashes.ts`, supply the example rigs through `goldenAssets` (and their
  declarations, with a computed sha256, in the reference specs) and add the cases `rig:file-rabbit@quiet`,
  `@mid`, `@loud`, `rig:file-robot@quiet`, `@mid`, `@loud` (creative) and `rig:file-palette@mid` (palette).
- [X] T029 [US4] Make sure the palette gate in `scripts/verify-gates.ts` exercises a rig asset in non-creative mode
  (SC-006).
- [X] T030 [US4] Run `npm run golden:update` for the new cases only; confirm that only `rig:file-*` keys were added
  and no existing key moved (SC-007), on arm64 here and x64 in CI.
- [X] T031 [US4] Add the `golden/CHANGES.md` row: `| 2026-12-… | rig | rig:file-rabbit@*, rig:file-robot@*,
  rig:file-palette@mid (7 added) | vocabulary 34 (maintainer decision, spec 040): rig files on the core rig
  primitive (issues #248, #253); host, bot and cel unchanged |`.

---

## Phase 7: User Story 5 — Two characters share a scene (P2)

**Goal**: two characters face each other and take turns to talk.
**Independent test**: quickstart step 7.

- [X] T032 [US5] In `src/primitives/registry.ts`, add `flip` to the `rig` entry (`type: "boolean"`, default `false`,
  desc "mirror left to right about x, so two characters can face each other"). In `draw`, when `flip` is true, wrap
  both the built-in path and `drawRigFile` in `save()`, `translate(cx, 0)`, `scale(-1, 1)`, `translate(-cx, 0)`,
  `restore()`. With `flip` false no call is added, so built-in hashes cannot move.
- [X] T033 [US5] Write `examples/rigs/dialogue.json`: rabbit at `x` 0.3, robot at `x` 0.7 with `flip: true`, two
  sequence clips (frames 0–59 the rabbit has `drive: amplitude`, 60–119 the robot), a reply gesture bound to the
  same oscillator period with an offset phase.
- [X] T034 [US5] In `scripts/verify-determinism.ts`, render the dialogue 120 frames twice (identical) and check that
  in frames 0–59 only the rabbit's mouth region changes with the signal and in 60–119 only the robot's (SC-009);
  check that a mirrored rig layer equals the unmirrored render flipped about `x` within the cross-type tolerance.
- [X] T035 [US5] In `scripts/lib/goldenHashes.ts`, add `rig:file-dialogue@mid` and `rig:host-flip@mid`; add the
  dialogue to the whole-composition budget cases in `scripts/verify-gates.ts`; extend the `golden/CHANGES.md` row of
  T031 to name the 2 extra cases (9 added).
  *Done 2026-12-20: the harness records every named case at quiet, mid and loud, so the five cases added 15
  frames (row says 15 added). The composition case is twelve rigs at the caps, half flipped (6,073 ops, 57 ms).*

---

## Phase 8: Polish and cross-cutting

- [X] T036 [P] Write `docs/rig-files.md`: what a rig file is, the fields and caps, controls and pose presets, slots,
  outline groups, colours and roles, declaring the asset, a complete worked example (the contract's minimal
  example), a two-character dialogue (facing with `flip`, turns with clips; contact is not yet possible, Issue #254),
  common mistakes (parent order, pivots, hands ending at the fingertips), and "draw original characters".
  Link it from the user guide's characters section and the site sidebar.
- [X] T037 [P] Regenerate the vocabulary record and site outputs (`npm run vocabulary`, `site:generate`,
  `loops:generate`, gallery) so `VOCABULARY.md`, `golden/vocabulary.json`, `docs/vocabulary.md` and the gallery show
  the new params; `site:check` passes.
- [X] T038 [P] Add a `CHANGELOG.md` entry under the next minor release (rig files; constitution 6.7.0; vocabulary 34).
- [X] T039 Model test (SC-008): give a model only `docs/rig-files.md` and `rigFileSchema()`, ask for a third original
  character; render it with the rabbit spec's motion; record the prompt, the number of attempts and the result in
  `specs/040-rig-files/quickstart.md` under "Results". Do not ship it unless it is original.
- [X] T040 Remove nothing from `research/040-vector-rig/`; add a line to its README pointing to `src/rigFile.ts`
  and `docs/rig-files.md` as the implementation.
  *Done 2026-12-20: a fresh agent given only the guide and the schema wrote an original owl (14 bones, 29 parts)
  that sanitised with no problems on the first attempt and played every pose preset and the mouth correctly. Its ten
  questions about the guide (part line colour, group order, angle direction, phase units, box placement) were
  answered in docs/rig-files.md.*
- [X] T041 Run `npm run verify` (at most 3 failed attempts, then stop and report); confirm against T001 that no
  existing reference hash moved; run `spec status --color=never`.
- [ ] T042 Roadmap: through `/speckit.roadmap.write`, move item 040 to `in-progress` when implementation starts and
  to `implemented` with the release in Notes when it ships; `verified` only on a maintainer decision.

---

## Dependencies

- Phase 1 → Phase 2 → US1 (Phase 3). US2, US3 and US4 depend on US1's `drawRigFile` (T012, T013) and can then run
  in parallel. US5 depends on US2 (the robot) and T028 (reference wiring). Polish after all stories.
- T009 depends on T024 for the `rigFileSchema` export (export a stub until then, or order T024 first).
- T028 depends on T015 and T019 (both example rigs). T030 depends on T027 and T028.

## Parallel examples

- Phase 2: T007 and T008 alongside T003–T006.
- After US1: T019 (robot), T022 (malformed set) and T024 (schema) at the same time.
- Polish: T036, T037 and T038 together.

## Implementation strategy

1. **MVP**: Phases 1–3. One original character acts from a declared rig file through the CLI.
2. Add US2 (a second body, shared motion) and US3 (safety and budget) before any release: rig files come from models.
3. US4 locks the reference frames and the palette gate; then polish and the model test.
