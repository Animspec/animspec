# Feature Specification: Puppet mesh plugin

**Feature Branch**: `038-puppet-mesh`

**Created**: 2026-12-20

**Status**: Draft

**Input**: User description: "Puppet mesh plugin (roadmap item 038, Issue #250), plugin tier, out of core. A plugin-tier primitive `ext:puppet/mesh`, registered through the existing plugin slot (spec 024), that bends one declared image asset with bones on a grid mesh, so painted or AI-generated character art can act (breathe, turn the head a little, raise an arm, sway cloth) without being cut into parts. [...] The code lives in its own repository and package, never in animspec `src/`. The one in-core part is documentation: plugins receive image assets through the sixth draw argument. Out of scope: parts with draw order (#251), swap slots (#252), rig files (#253), bone attachments (#254), lag chains (#255, parked)."

## Context

- Roadmap item 038 (`.specify/memory/roadmap.md`), Issue #250. Builds on spec 024 (the plugin slot).
- Scope (out) of the roadmap item: puppet or image warping in core. The 2026-12-02 decision holds for core; this
  feature exists only as a plugin, proven by the plugin verifier rather than by the core reference sets.
- A prototype of about 60 lines was tested on 2026-12-14 (5 bones, a 16 × 28 mesh, 180 frames at 1280 × 720: no
  visible seams, a repeat render of 60 frames byte-identical, flash check passed). It is not available on this
  machine; this specification is written from Issue #250.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Make one painted character breathe and move (Priority: P1)

A spec author has one painted (or AI-generated) full-body character image. They declare it as an asset, declare the
puppet plugin, place one puppet layer with a few bones (spine, neck, head, upper arm, forearm), and bind bone
rotations and stretch to signal features or oscillators. The character breathes, nods and raises an arm across the
clip without the art being cut into parts.

**Why this priority**: This is the whole point of the plugin; every later puppet feature (#251–#255) builds on it.

**Independent Test**: Render a short clip of one puppet layer with five bones and bound rotations; the character
visibly moves, and two renders of the same spec, signal and seed are byte-identical.

**Acceptance Scenarios**:

1. **Given** a spec that declares the plugin and an image asset, and one puppet layer with five bones, **When** a
   bone's rotation is bound to an oscillator, **Then** the part of the image around that bone turns with it and the
   rest of the image stays in place, with a smooth blend where they meet.
2. **Given** all bone rotations and stretches at zero and sway off, **When** the layer is rendered, **Then** the
   image appears undistorted at its placed position and size.
3. **Given** the same spec, signal and seed, **When** the clip is rendered twice, **Then** every frame is
   byte-identical between the two renders.

---

### User Story 2 - Sway cloth and hair below a height (Priority: P2)

The author marks a height on the character (for example the waist) and turns on sway, so a skirt, cape or hair below
that line moves gently on its own, without extra bones.

**Why this priority**: Idle motion is what stops a still image from reading as a paper cut-out, and it needs no
rigging skill.

**Independent Test**: With every bone at rest and sway on, render frames at several times; only the region below
the sway height moves, and it moves more the further down it is.

**Acceptance Scenarios**:

1. **Given** sway on with a set amount and start height, **When** frames at different times are rendered, **Then**
   the image above the start height is unchanged and the region below it moves, increasing with distance below.
2. **Given** sway driven from a signal feature, **When** the feature rises, **Then** the sway grows with it.

---

### User Story 3 - A host admits the plugin on the same terms as core (Priority: P2)

A host application (for example Motion Studio) loads the puppet plugin and runs the published plugin verifier on it
before admitting it.

**Why this priority**: Plugin output sits outside core's byte-identical guarantee; the verifier is how a host trusts
it, so the plugin is not usable by hosts until it passes.

**Independent Test**: Run the plugin verifier against the plugin; every check passes.

**Acceptance Scenarios**:

1. **Given** the plugin package, **When** the plugin verifier runs, **Then** the purity, palette, reactivity, budget
   and determinism checks all pass, including the reduced-flicker-off (flash) path.
2. **Given** a spec that uses a puppet layer without declaring the plugin, or with a different version, **When** the
   spec is validated, **Then** the puppet layer is dropped, as for any undeclared plugin layer.

---

### User Story 4 - Plugin authors know how to read image assets (Priority: P3)

A plugin author reads animspec's plugin documentation and learns that declared image assets reach a plugin's draw
function through its sixth argument (the draw context), keyed by asset id, along with creative mode and the
per-layer seed.

**Why this priority**: It is the only change in animspec itself, and it unblocks every image-based plugin, not just
this one.

**Independent Test**: The plugin contract documentation names the sixth draw argument, its asset map, creative mode
and per-layer seed, with a short example that reads an asset.

**Acceptance Scenarios**:

1. **Given** the plugin documentation, **When** an author looks up how to read an image asset, **Then** they find
   the sixth draw argument described with an example, and that the asset may be absent.

### Edge Cases

- The named asset is not declared or not supplied by the host: the layer draws nothing and does not fail the frame.
- The bones string is malformed (wrong field count, non-numeric values, a parent that does not exist or comes later,
  a non-positive radius): malformed bones are ignored; if none remain, the image is drawn undistorted.
- More than eight bones are given: bones after the eighth are ignored, since only r0..r7 and s0..s7 exist.
- A point lies far from every bone: it keeps its rest position (the small rest weight dominates).
- Extreme rotations or stretches within the allowed range: the image may smear (a known limit of one drawing), but
  nothing is drawn outside the layer's bounds by more than the bent mesh itself, and no frame fails.
- Mesh density at its maximum: the layer stays within the drawing-operation budget.
- Creative mode off: the art is mapped to the palette, like the core `image` primitive, so the palette check holds.
- Pixel mode on: the layer behaves predictably (no smoothing is promised); exact pixel-mode behaviour is a plan
  decision.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The plugin MUST register through the existing plugin slot as plugin id `puppet` with one primitive,
  so a spec layer uses the type `ext:puppet/mesh` and declares the plugin with its exact version.
- **FR-002**: The primitive MUST draw one declared image asset, chosen by an `asset` id param (default `main`).
- **FR-003**: The primitive MUST accept a `bones` string param: bones separated by `;`, each
  `name x0 y0 x1 y1 radius parent`, with coordinates and radius as fractions of the image, and `parent` either a
  bone name given earlier or `-` for none.
- **FR-004**: The primitive MUST expose, per bone slot 0–7, a rotation param (`r0`..`r7`, in degrees) and a stretch
  param (`s0`..`s7`), all numeric and bindable; a child bone MUST inherit its parent's rotation and stretch.
- **FR-004a**: The primitive MUST offer a `drive` param (`level` or `none`, default `level`) that adds a small
  breathing stretch from the signal level, so the default layer reacts to the signal, and a `colour` param
  (`asset` or `palette`, default `asset`) with the same meaning as on the core `image` primitive.
- **FR-005**: Each point of the image's grid mesh MUST move by a blend of the bones' transforms, weighted by its
  distance to each bone segment with a smooth falloff set by the bone's radius, plus a small rest weight that keeps
  far points in place.
- **FR-006**: The mesh density MUST be set by `cols` and `rows` params, bounded so the densest mesh stays within the
  drawing-operation budget.
- **FR-007**: The primitive MUST offer cloth sway params (`sway`, `sway2`, `swayFrom`, `swayAmount`) that move only
  the region below `swayFrom`, increasing with distance below it, as a closed-form function of time and the bound
  values.
- **FR-008**: The primitive MUST be placed and sized by `x`, `y` and `size` params, like other placed primitives.
- **FR-009**: Every param MUST be a number, boolean, enum or string, with bounds and defaults, per the primitive
  param rules; out-of-range values are clamped by the validator.
- **FR-010**: Output MUST be deterministic: the same spec, signal and seed produce byte-identical frames in repeat
  renders, with no time, randomness other than the layer seed, file or network access while drawing.
- **FR-011**: Any frame MUST be renderable on its own: a frame's output depends only on that frame's time and
  bound values, never on earlier frames.
- **FR-012**: In creative mode the art MUST keep its own colours; otherwise it MUST be mapped to the palette, as the
  core `image` primitive does.
- **FR-013**: The plugin MUST pass every check of the published plugin verifier (purity, palette, reactivity,
  budget, determinism), including the reduced-flicker-off path.
- **FR-014**: A missing asset or malformed bones MUST never fail a frame (see Edge Cases).
- **FR-015**: The plugin's code MUST live in its own repository and package, never in animspec's `src/`, and MUST
  declare a valid SPDX licence.
- **FR-016**: animspec's plugin documentation MUST describe the sixth draw argument (draw context): the asset map
  keyed by id (possibly absent), creative mode and the per-layer seed, with an example. This is the only change in
  the animspec repository besides this spec.

### Key Entities

- **Puppet layer**: one `ext:puppet/mesh` layer in a spec: the asset it bends, its bones, pose params, sway params,
  placement and mesh density.
- **Bone**: a named segment on the image (start and end point, radius of influence, optional parent) whose rotation
  and stretch bend nearby image regions.
- **Mesh**: the grid laid over the image whose points move with the bones and between which the image is drawn.
- **Image asset**: the declared, digest-pinned bitmap the host supplies by id (spec 022).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A 180-frame clip of a five-bone puppet on a 16 × 28 mesh at 1280 × 720 renders with no visible seams
  between mesh cells in any still frame.
- **SC-002**: Two renders of the same 60-frame clip produce byte-identical frames, every frame.
- **SC-003**: Frames 100–120 rendered on their own are byte-identical to the same frames from a full render.
- **SC-004**: The plugin verifier reports all five checks passed.
- **SC-005**: At the densest allowed mesh, one frame at 1920 × 1080 uses at most 3,000 drawing operations.
- **SC-006**: A spec author can make a character breathe, nod and raise an arm with one puppet layer and at most
  five bones, without cutting the art into parts.

## Assumptions

- The roadmap item's number is used for the spec folder (`specs/038-puppet-mesh`), matching roadmap item 038,
  rather than the next free folder number, so `spec status` and the roadmap refer to the same work.
- The plugin lives in the `Animspec/puppet` repository and is published as `@animspec/puppet` (decided
  2026-12-20).
- The plugin is licensed under the same licence as animspec (Apache-2.0) unless the maintainer chooses otherwise.
- Bones are placed by hand in this feature; rig files and automatic placement come with #253.
- One image per layer; multiple parts, swap slots, attachments and lag chains are later features (#251, #252,
  #254, #255).
- The plugin depends on the published animspec package (1.0.0 or later) for the plugin slot and verifier.
- Known limits, accepted: one drawing, so large moves smear and nothing is painted behind a limb; no new angles or
  expression changes.
