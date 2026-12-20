---

description: "Tasks for spec 038: the puppet mesh plugin"
---

# Tasks: Puppet mesh plugin

**Input**: Design documents from `/specs/038-puppet-mesh/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: Included. The spec's success criteria (SC-001 to SC-005) and FR-013/FR-014 are checks, so each story has
the tests that prove it.

**Organization**: Tasks are grouped by user story so each can be built and checked on its own.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: The user story the task belongs to (US1–US4)

## Path conventions

- Paths starting `puppet/` are in the `Animspec/puppet` repository (plan.md, Source code).
- Paths without that prefix are in this animspec repository.

---

## Phase 1: Setup (shared infrastructure)

**Purpose**: an empty, buildable plugin package in `Animspec/puppet`.

- [ ] T001 Clone `Animspec/puppet` next to animspec and create the layout from plan.md: `puppet/src/`, `puppet/test/`, `puppet/scripts/`, `puppet/fixtures/`
- [ ] T002 Create `puppet/package.json`: name `@animspec/puppet`, version `0.1.0`, `"type": "module"`, `"license": "Apache-2.0"`, `"engines": { "node": ">=22" }`, `main`/`exports` pointing at `dist/index.js` with types, `peerDependencies` `{ "animspec": ">=1.0.0 <2" }`, `devDependencies` `animspec`, `typescript`, `tsx`, `@types/node`; scripts `build` (`tsc`), `test` (`node --import tsx --test test/*.test.ts`), `verify` (`npm run build && npm test && tsx scripts/verify.ts`)
- [ ] T003 [P] Create `puppet/tsconfig.json` (ES2022, NodeNext modules, strict, `outDir` `dist`, declarations on), `puppet/.gitignore` (`node_modules`, `dist`), and `puppet/LICENSE` (Apache-2.0 full text, copyright the animspec authors)
- [ ] T004 [P] Create `puppet/README.md`: what the plugin is (one paragraph), that it is plugin tier and out of animspec core, install, `registerPlugin`, the spec example from contracts/plugin-module.md, and a link to contracts/mesh-params.md

---

## Phase 2: Foundational (blocking prerequisites)

**Purpose**: the pieces every story uses: the canvas source, bones parsing and the param schema.

**⚠️ No user story work can begin until this phase is complete.**

- [ ] T005 Implement `puppet/src/canvas.ts`: resolve `@napi-rs/canvas` through the installed `animspec` package with `createRequire` anchored at `require.resolve("animspec")`, and export `createCanvas(w, h)` (research R2); throw a clear error at import time if `animspec` is not installed
- [ ] T006 [P] Implement `puppet/src/bones.ts`: parse the `bones` string per data-model.md "Bone": entries split by `;`, each `name x0 y0 x1 y1 radius parent`; `name` "1–16 of `a-z 0-9 -`, unique"; `radius` "number > 0"; `parent` "`-`, or the name of a bone listed earlier"; slot = position 0–7, "entries after the eighth are ignored"; an invalid entry is skipped together with its descendants; never throws; returns an ordered array of valid bones with their parent index
- [ ] T007 [P] Write unit tests in `puppet/test/bones.test.ts`: valid five-bone string; empty string; wrong field count; non-numeric field; radius 0; parent listed later; duplicate name; nine bones (ninth ignored); a skipped parent drops its children
- [ ] T008 Implement the param schema in `puppet/src/mesh.ts` exactly as contracts/mesh-params.md (types, bounds, defaults, descriptions; `bones` "maxLen 600"; `asset` "maxLen 16"; `cols` 2..24 default 12; `rows` 2..33 default 20 (amended, research R8); category `sprite`), with a `draw` that returns immediately for now
- [ ] T009 Implement `puppet/src/index.ts`: the default export `{ id: "puppet", version: <package.json version>, licence: "Apache-2.0", primitives: [mesh] }` per contracts/plugin-module.md, reading the version from `package.json` at build time (not at draw time)
- [ ] T010 Add a registration test in `puppet/test/register.test.ts`: `registerPlugin(plugin)` from `animspec` does not throw, and `validateAnimSpec` keeps an `ext:puppet/mesh` layer when the spec declares `plugins.puppet.version` equal to the package version and drops it otherwise (User Story 3, acceptance 2)

**Checkpoint**: `npm run build` and `npm test` pass in `puppet/`; the plugin registers and its layers validate.

---

## Phase 3: User Story 1 - Make one painted character breathe and move (Priority: P1) 🎯 MVP

**Goal**: one puppet layer bends one image with up to eight bones, deterministically.

**Independent Test**: render a five-bone fixture with a bound rotation; the arm moves; two renders are
byte-identical; frames 100–120 alone equal the same frames of a full render.

### Implementation for User Story 1

- [ ] T011 [US1] Implement weights in `puppet/src/skin.ts`: build the `cols × rows` grid in image fractions; per point and valid bone, weight `exp(-(d/r)^2)` with `d` the distance to the bone segment; rest weight 0.05; normalise; cache by the exact (bones string, cols, rows) key (research R5, data-model.md "Mesh")
- [ ] T012 [US1] Implement per-frame positions in `puppet/src/skin.ts`: each bone's transform = parent's transform, then rotation by `r<slot>` degrees about the bone's start, then stretch along its axis by `1 + s<slot>`; a point's position = weighted blend of its transformed positions and its rest position (research R5)
- [ ] T013 [P] [US1] Write unit tests in `puppet/test/skin.test.ts`: all poses zero gives every point its rest position; a point on a bone far from others follows that bone's rotation; a child bone inherits its parent's rotation; weights sum to 1; the cache returns the same weights for the same key
- [ ] T014 [US1] Implement creative-mode drawing in `puppet/src/draw.ts`: split each cell into two triangles; for each, compute the affine map from source triangle (asset pixels) to destination (placed by `x`, `y`, `size`), clip to the destination triangle pushed out 0.75 px from its centroid, set the transform and draw the asset; smoothing on (research R4); one counted draw per triangle. *Superseded by research R4's amendment: the mesh is rasterised in software.*
- [ ] T015 [US1] Implement the `drive` param in `puppet/src/mesh.ts`: `level` adds a breathing stretch along bone slot 0 proportional to the frame's signal level (as `image`'s `drive` pulses with amplitude); `none` adds nothing (research R7)
- [ ] T016 [US1] Wire `draw` in `puppet/src/mesh.ts`: read `dctx.assets?.[asset]` and return when missing or zero-sized; parse bones (T006); compute positions (T012, T015); draw with T014 when `colour` is `asset` and `dctx.creative` is true; draw the image undistorted when no bone is valid; never throw (FR-014)
- [ ] T017 [P] [US1] Create the fixtures: an original painted full-body test character in `puppet/fixtures/hero.png` (not a recognisable existing character) with its sha256 and size in `puppet/fixtures/assets.json`; a five-bone spec `puppet/fixtures/five-bones.json` (from contracts/plugin-module.md, `r3` bound to an `osc`); a 180-frame signal track `puppet/fixtures/t.asft` made with animspec's `encodeSignalTrack`
- [ ] T018 [US1] Implement the repeat-render and range-render checks in `puppet/scripts/verify.ts`: render the five-bone fixture twice at 1280 × 720 in creative mode with `drawSpec` and hash each frame (SC-002, frames 0–59); render frames 100–120 alone and compare with the same frames from a full 0–179 render (SC-003); exit 1 on any difference

**Checkpoint**: User Story 1 works on its own in creative mode: the character moves and both checks pass.

---

## Phase 4: User Story 2 - Sway cloth and hair below a height (Priority: P2)

**Goal**: closed-form sway below `swayFrom`, bindable through `swayAmount`.

**Independent Test**: with every bone at rest and sway on, frames at different times differ only below `swayFrom`,
more further down.

- [ ] T019 [US2] Implement `puppet/src/sway.ts`: horizontal offset `swayAmount × k² × (sin(2π·sway·t) + 0.5·sin(2π·sway2·t + 1))` for points below `swayFrom`, `k` = depth below `swayFrom` as a fraction of the remaining height, 0 above it; a component with frequency 0 contributes nothing (research R6)
- [ ] T020 [US2] Apply the sway offset after skinning in `puppet/src/skin.ts` (positions = skinned + sway, then placement)
- [ ] T021 [P] [US2] Write unit tests in `puppet/test/sway.test.ts`: zero above `swayFrom`; grows with depth below it; zero when both frequencies are 0; linear in `swayAmount`; the same `t` always gives the same offset

**Checkpoint**: User Stories 1 and 2 both work; sway needs no bones.

---

## Phase 5: User Story 3 - A host admits the plugin on the same terms as core (Priority: P2)

**Goal**: the plugin passes every check of `animspec/verify`, including the palette check and the budget.

**Independent Test**: `npx animspec verify-plugin ./dist/index.js` exits 0.

- [ ] T022 [US3] Implement the palette path in `puppet/src/draw.ts` (research R3): when not (`colour` is `asset` and `dctx.creative`), warp onto an off-screen canvas from `puppet/src/canvas.ts` sized to the bent mesh's bounding box (smoothing off), map every pixel to the nearest of `palette.bg`, `palette.fg`, `palette.accent` and the declared roles (as `paletteMapped` in `src/primitives/registry.ts:334` does), threshold alpha at one half, then draw the result onto the frame with one counted draw. *Superseded by research R3's amendment: map the source, then rasterise with nearest sampling.*
- [ ] T023 [US3] Implement pixel mode in `puppet/src/draw.ts`: when `dctx.pixel` is true, place the layer on whole pixels and use nearest sampling for the art's own colours too (research R9)
- [ ] T024 [US3] Add the verifier step to `puppet/scripts/verify.ts`: run `verifyPlugin(plugin)` from `animspec/verify` and fail unless all five checks pass; print each check's measured value
- [ ] T025 [US3] Add the budget and seam checks to `puppet/scripts/verify.ts`: count drawing operations for the densest mesh (`cols` 24, `rows` 33) in creative mode at 1920 × 1080 and fail above 3,000 (SC-005); render the five-bone fixture at 1280 × 720 over a contrasting background for 180 frames and fail if any background-coloured pixel lies inside the bent image's outline (SC-001)
- [ ] T026 [US3] Add the malformed-input checks to `puppet/scripts/verify.ts`: missing asset id, empty bones, a parent listed later, nine bones; each renders without throwing (FR-014)
- [ ] T027 [US3] Run `npx animspec verify-plugin ./dist/index.js` and `npm run verify` in `puppet/`; if the palette path exceeds 50 ms at 1080p, cache the palette mapping per (asset, palette) and map only the bounding box (plan.md risk), then re-run

**Checkpoint**: the plugin is admissible by a host; `npm run verify` in `puppet/` passes.

---

## Phase 6: User Story 4 - Plugin authors know how to read image assets (Priority: P3)

**Goal**: animspec's plugin documentation describes the sixth draw argument.

**Independent Test**: `docs/user-guide.md` "Plugins" names the sixth argument, its asset map, creative mode and the
per-layer seed, with an example.

- [x] T028 [P] [US4] Add the "What `draw` receives" bullet and its example (at most six lines) to the "Plugins" section of `docs/user-guide.md` (line 397), exactly as contracts/plugin-docs.md specifies; change no code
- [ ] T029 [US4] Run `npm run site:check` and `npm run check` in animspec to confirm the documentation change breaks nothing

**Checkpoint**: all four stories are done.

---

## Phase 7: Polish and cross-cutting concerns

- [ ] T030 [P] Add a CI workflow `puppet/.github/workflows/verify.yml` that runs `npm ci && npm run verify` on Node 22 for pushes and pull requests (one workflow, one job, as animspec)
- [ ] T031 [P] Render a short demo loop of the fixture (creative mode) to `puppet/docs/demo.gif` and show it in `puppet/README.md`
- [ ] T032 Run the full quickstart (quickstart.md steps 1–7) and record the results in `specs/038-puppet-mesh/checklists/requirements.md` notes
- [ ] T033 Run `/speckit.roadmap.debrief` for item 038, then propose its status change through `/speckit.roadmap.write` (implemented, with the evidence)

---

## Dependencies and execution order

### Phase dependencies

- **Setup (Phase 1)**: none.
- **Foundational (Phase 2)**: needs Setup; blocks every story.
- **US1 (Phase 3)**: needs Foundational. The MVP.
- **US2 (Phase 4)**: needs T012 (positions) from US1; otherwise independent.
- **US3 (Phase 5)**: needs US1's drawing (T014, T016); the verifier needs the palette path (T022).
- **US4 (Phase 6)**: independent of the plugin code; can run any time after Setup, in animspec.
- **Polish (Phase 7)**: after the stories it covers.

### Within each story

- Unit tests next to their module ([P] where the file differs).
- Weights before positions before drawing before wiring `draw`.

### Parallel opportunities

- Setup: T003 and T004.
- Foundational: T006 and T007 alongside T005; T008–T010 after them.
- US1: T013 and T017 alongside T014–T016.
- US2: T021 alongside T019–T020.
- US4: T028 at any time, in parallel with every plugin phase.
- Polish: T030 and T031.

## Parallel example: User Story 1

```text
Task: "T013 [US1] Unit tests for skinning in puppet/test/skin.test.ts"
Task: "T017 [US1] Fixtures in puppet/fixtures/"
(while T014–T016 are implemented in sequence)
```

## Implementation strategy

### MVP first (User Story 1 only)

1. Phases 1 and 2.
2. Phase 3 (US1): the character moves in creative mode, repeat and range renders match.
3. Stop and check: render the fixture and look at it.

### Incremental delivery

1. US1: a working puppet in creative mode (demo-able).
2. US2: sway, for idle motion.
3. US3: the palette path and the verifier, so hosts can admit it (needed before publishing).
4. US4: the animspec documentation (its own small pull request in animspec).
5. Polish: CI, demo, debrief.

## Notes

- The plugin repository is private while it is built; make it public before publishing `@animspec/puppet`.
- Publishing to npm needs the `@animspec` scope on npmjs.com (the maintainer creates it).
- #251–#255 are out of scope here; each gets its own spec under roadmap item 038.
