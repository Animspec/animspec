# Feature Specification: Vector characters from rig files

**Feature Branch**: `040-rig-files`

**Created**: 2026-12-20

**Status**: Draft

**Input**: User description: "Vector characters from rig files (roadmap item 040, Issues #248 and #253), in core. The core `rig` primitive gains a way to draw a character from a rig file: data that describes any vector character, so a model can draw whatever character it wants while animspec supplies the motion every character shares. [...] Out of scope: changing host, bot or cel in place; bitmap characters (puppet plugin, item 038); pixel sprite and stickman; four-legged or winged control sets beyond the shared biped controls (a later step); gradients. Characters are vector by default; recognisable existing characters must not be shipped as examples."

## Context

- Roadmap item 040 (`.specify/memory/roadmap.md`, amended to 1.4.0 on 2026-12-20), Issues #248 and #253.
- Decided 2026-12-20 by the maintainer: animspec characters are vector by default; rig files belong in the core
  `rig` primitive, not a plugin; item 040 no longer depends on 039 (a rig file draws a whole character as one
  layer). Bitmap characters, such as AI-generated images, stay with the puppet plugin (item 038).
- Research in `research/040-vector-rig/` (2026-12-20): a character drawn from vector parts on a skeleton cost 108
  counted operations and 1.8 ms per frame at 1920 × 1080; a generic engine drew two different original characters
  (a rabbit, 44 parts; a robot, 35 parts) from data alone, playing the same motion, at about 66 operations and
  1.8 ms. All five plugin verifier checks passed for both experiments.
- The existing `rig` primitive draws three built-in characters (`host`, `bot`, `cel`) posed by named values
  (mouth, eyes, head tilt, arm pose) with a signal-driven mouth and a seeded blink. Its reference frames must not
  move.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - A model draws its own character and it acts (Priority: P1)

A model (or a person) writing a spec wants a character of its own design: a rabbit, a robot, a knight. It writes
the character as a rig file (its shapes in a standing rest pose, the joints they hang from, which shapes are eyes
and mouths, and which colours are which roles), declares the file in the spec like an image, and adds a `rig`
layer that names it. The character then waves, tilts its head, breathes, blinks and talks with the sound, without
the model writing any animation code.

**Why this priority**: it is the point of the feature: any vector character, drawn by whoever writes the spec,
with animspec supplying the motion.

**Independent Test**: write one original character as a rig file, declare it, bind an arm and the head to
oscillators, render 120 frames with a speech-like signal: the arm and head move, the eyes close briefly at least
once, the mouth changes shape with the signal, and two renders are byte-identical.

**Acceptance Scenarios**:

1. **Given** a declared rig file and a `rig` layer naming it, **When** the spec renders, **Then** the character is
   drawn from the file's shapes in their draw order, at the layer's position and size.
2. **Given** the layer binds a named control (for example the right arm) to an oscillator, **When** frames are
   rendered over one period, **Then** the shapes hanging from that joint and its children rotate about their
   pivots, and no other shape moves.
3. **Given** a rig whose mouth shapes are tagged by openness, **When** the signal level rises from quiet to loud,
   **Then** the drawn mouth moves from the closed shape through the open shapes.
4. **Given** a rig whose eye shapes are tagged open and closed, **When** a clip of several seconds renders,
   **Then** the closed eyes are drawn briefly at a regular interval and the open eyes otherwise.
5. **Given** the same spec, signal and seed, **When** the clip renders twice, **Then** every frame is
   byte-identical, and a frame range rendered alone matches the same frames of the full render.

---

### User Story 2 - Different bodies share the same motion (Priority: P1)

A spec author swaps one character for another by changing only which rig file the layer names. A rabbit and a
robot, built with different shapes and joints, both answer the same named controls, so the same motion plays on
either.

**Why this priority**: shared motion is what makes "the model draws, animspec moves" work; without it every
character needs its own animation.

**Independent Test**: two original characters as rig files with different parts and joints; two specs identical
except for the rig named; both render, both move their arm, head and mouth, and neither has a missing or stray
shape.

**Acceptance Scenarios**:

1. **Given** two rig files that both map the shared arm, head and lean controls to their own joints, **When** the
   same layer settings are applied to each, **Then** both characters perform the same gesture.
2. **Given** a rig that does not map a control the spec sets (for example legs on a character without legs),
   **When** the spec renders, **Then** that control is ignored and the rest of the character still moves.
3. **Given** a rig with joints marked to sway (ears, a tail, an antenna, a scarf end), **When** a clip renders,
   **Then** those parts swing back and forth on their own while the controlled joints follow the spec.

---

### User Story 3 - Rig files are safe and stay within budget (Priority: P1)

A host accepts rig files written by models it does not fully trust. Whatever a rig file contains, it cannot run
anything, cannot make a frame exceed the frame budget, and cannot stop a render.

**Why this priority**: rig files are written by models; a broken or oversized file must degrade, never fail or
slow the render.

**Independent Test**: a set of malformed and oversized rig files (unknown parents, parts on missing joints, paths
that do not parse, too many parts, oversized paths, wrong types, a file that is not a rig at all): every one
renders without an error, and every valid rig at the caps stays within the frame budget.

**Acceptance Scenarios**:

1. **Given** a rig with a joint whose parent does not exist, a part on a missing joint, or a shape that does not
   parse, **When** it renders, **Then** those entries are skipped, the rest is drawn, and a diagnostic names what
   was skipped.
2. **Given** a rig over the caps (joints, parts, shape length), **When** it renders, **Then** the entries past the
   caps are ignored and the frame stays within the frame budget.
3. **Given** a rig file whose declared checksum does not match, or that is missing, **When** the spec renders,
   **Then** the layer draws nothing and the render continues, as for a missing image.
4. **Given** any rig file, **When** it is loaded, **Then** no part of it is executed: it is data only.

---

### User Story 4 - Palette mode and existing rigs are unaffected (Priority: P2)

A host renders outside creative mode, or uses the built-in `host`, `bot` or `cel` rigs. Rig-file characters use
only palette colours there, and the built-in rigs draw exactly as before.

**Why this priority**: the palette gate and the reference frames are guarantees every primitive keeps.

**Independent Test**: render a rig-file character outside creative mode and check every pixel is on the palette
(blends between palette colours allowed, as the palette gate allows); render the existing reference frames for
`host`, `bot` and `cel` and compare them with the recorded references.

**Acceptance Scenarios**:

1. **Given** a rig file whose colours name palette roles, **When** it renders outside creative mode, **Then** each
   shape uses its role's palette colour and the palette gate passes.
2. **Given** creative mode, **When** it renders, **Then** each shape uses its own creative colour.
3. **Given** a spec using `host`, `bot` or `cel`, **When** it renders after this feature, **Then** the frames are
   identical to the recorded reference frames.

---

### User Story 5 - Two characters share a scene (Priority: P2)

A spec author puts two characters in one scene: they stand facing each other, take turns to talk, and answer each
other's gestures.

**Why this priority**: a dialogue between characters is the most common scene after a single host; without facing
each other, two characters look like they are talking to the audience side by side.

**Independent Test**: one spec with the rabbit on the left and the robot on the right, mirrored to face it; the
clip is cut into two time ranges in which only one of them has its mouth driven by the signal; render 120 frames:
each faces the other, only the speaker's mouth moves in its range, and two renders are byte-identical.

**Acceptance Scenarios**:

1. **Given** a `rig` layer with mirroring on, **When** it renders, **Then** the character is drawn mirrored left to
   right about its own centre, and its controls keep their meaning for the character (its right arm is still its
   right arm, and `wave` still waves).
2. **Given** two `rig` layers in one spec, **When** it renders, **Then** both draw and move independently, in layer
   order, whether they use the same rig file or different ones.
3. **Given** a spec cut into time ranges where only one character's mouth follows the signal, **When** the clip
   renders, **Then** in each range only that character's mouth moves with the sound.
4. **Given** two characters bound to the same oscillator period with offset phases, **When** the clip renders,
   **Then** one character's gesture follows the other's on a fixed beat.

---

### Edge Cases

- A rig with no valid parts: the layer draws nothing.
- A rig with a joint loop or a parent listed after its child: the joint is skipped with its descendants.
- Two parts with the same draw order: they draw in file order.
- A swap slot with no matching shape for the current state (for example no "wide open" mouth): nothing is drawn
  for that slot in that state; other shapes are unaffected.
- A control value at its bound (for example an arm at 180°): the character draws; shapes may overlap.
- The same rig used by two layers in one spec: both draw independently.
- A rig file larger than the size cap: treated as invalid; the layer draws nothing.
- Pixel mode: positions snap as other primitives do in pixel mode, and colours resolve to palette roles.
- Reduced flicker: the blink stays (it is slow); no part flashes.
- Two characters overlapping on screen: drawn in layer order; no character hides behind another's part except by
  layer order.
- Mirroring a built-in rig (`host`, `bot`, `cel`): it mirrors too; with mirroring off (the default) its frames are
  unchanged.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: A spec MUST be able to declare a rig file as an asset with a checksum and size information, the way
  image assets are declared, and a host MUST supply it the way it supplies images.
- **FR-002**: The `rig` primitive MUST be able to draw a declared rig file named by the layer; the built-in `host`,
  `bot` and `cel` characters MUST remain available and unchanged.
- **FR-003**: A rig file MUST describe, in the character's rest pose: a design box; named colours, each with a
  creative colour and a palette role; joints as pivot points with an optional parent; and shapes as vector path
  data, each naming its joint, draw order, colour and outline width.
- **FR-004**: A joint MAY take one named shared control, a rest angle, sway (an amount and a phase) and the
  breathing stretch. The shared controls MUST cover a standing biped: right and left upper arm, forearm and hand,
  head, lean, right and left leg. Rotation is in degrees, positive clockwise, as the existing `rig` head tilt.
- **FR-005**: Moving a joint MUST move every shape on that joint and on its descendants, rotating about the
  joint's pivot; shapes on other joints MUST NOT move.
- **FR-006**: Shapes MAY carry a swap slot: eyes (open, closed) and mouth (closed, open, wide). animspec MUST pick
  the eye state from a regular blink and the mouth state from the mouth value plus, when driven, the signal level,
  matching how the built-in rigs drive their eyes and mouth.
- **FR-007**: Shapes MAY share an outline group; a group MUST be drawn with all its outlines before all its fills,
  so shapes in the group join without visible seams.
- **FR-008**: All motion (controls, sway, breathing, blinking, talking) MUST be a closed form of the frame's time,
  the signal values and the layer's params, so any frame renders alone and repeat renders are byte-identical.
- **FR-009**: Outside creative mode, and in pixel mode, every shape MUST use its colour's palette role; in creative
  mode it MUST use the creative colour (the Principle III exception for declared rig assets, Boundaries).
- **FR-010**: Validation MUST skip, never fail on: a joint with a missing or later-listed parent (with its
  descendants), a shape on a missing joint, a shape whose path does not parse, a colour name not defined (it
  falls back to the foreground role), and entries of the wrong type. A diagnostic MUST name each skipped entry.
- **FR-011**: Caps on joints, shapes, path length and file size MUST be chosen so a rig at every cap stays within
  the frame budget (3,000 counted operations and 50 ms at 1920 × 1080); entries past a cap MUST be ignored.
- **FR-012**: A rig file MUST be data only; loading or drawing it MUST NOT execute anything from it.
- **FR-013**: Adding rig files MUST be recorded as a vocabulary change with a `golden/CHANGES.md` row; no existing
  reference frame may change.
- **FR-014**: The rig-file format MUST be documented for spec authors and models (fields, controls, slots,
  colour roles, caps, a short worked example), and the prompt and schema given to models MUST describe it.
- **FR-015**: Any example rig shipped with animspec MUST depict an original character, never a recognisable
  existing one.
- **FR-016**: A `rig` layer MUST offer a mirror option (off by default) that draws the character mirrored left to
  right about its horizontal centre, for rig files and built-in rigs alike. Control angles stay in the character's
  own frame, so poses keep their meaning when mirrored.
- **FR-017**: Several `rig` layers in one spec MUST draw and move independently, including two layers naming the
  same rig file. Turn-taking is expressed with the existing time ranges (clips) and per-layer `drive`; the
  documentation MUST show a two-character dialogue.

### Key Entities

- **Rig file**: one character as data: design box, colours, joints, shapes. Declared in a spec as an asset with a
  checksum.
- **Joint**: a pivot point in the rest pose with an optional parent, optional shared control, rest angle, sway and
  breathing stretch.
- **Shape**: vector path data in the rest pose on one joint, with draw order, colour, outline width, and optionally
  an outline group and a swap slot with a state.
- **Colour**: a name with a creative colour and a palette role.
- **Shared control**: a named, bindable layer value (for example the right upper arm) that any rig may map to one
  of its joints.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Two original characters with different bodies, written only as rig files, play the same 120-frame
  spec motion: in each, the controlled limb and head move, the eyes close at least once, and the mouth shows at
  least two different shapes.
- **SC-002**: Two renders of the same 120-frame clip are byte-identical, every frame, for each test character.
- **SC-003**: Frames 100 to 120 rendered alone match the same frames of a full render.
- **SC-004**: A rig at every cap renders a frame within 3,000 counted operations and 50 ms at 1920 × 1080 on the
  reference machines.
- **SC-005**: Every rig in a set of at least 10 malformed or oversized rig files renders without an error, and
  each skipped entry is reported.
- **SC-006**: A rig-file character rendered outside creative mode passes the palette gate.
- **SC-007**: The recorded reference frames for `host`, `bot` and `cel` are unchanged.
- **SC-009**: A two-character dialogue (two different rig files, facing each other, two speaking turns) renders
  120 frames byte-identically twice; in each turn only the speaker's mouth changes; the scene stays within the
  whole-composition budget.
- **SC-008**: A model given only the documentation writes a third original character as a rig file that renders
  and moves on its first or second attempt.

## Boundaries *(mandatory, constitution Principle VII)*

### Outcome

- **For a model or person writing a spec**: any vector character they draw as a rig file talks, blinks, moves, sways
  and breathes, with no animation code, within the frame budget and byte-identical on repeat.
- **For animspec**: characters are vector by default; bitmap characters stay with the puppet plugin (item 038).

### In scope

- The rig-file format (version 1), its validation and caps, and its documentation for authors and models.
- A second kind of declared asset, a rig file, beside image assets: declared by id with its sha256, supplied by the
  host already parsed, and checked by digest in the command-line renderer.
- New params on the existing `rig` primitive that name a rig asset and drive the shared controls, and a mirror
  option for all rigs (off by default); `host`, `bot` and `cel` frames unchanged.
- Several characters in one scene: independent layers, facing each other, taking turns through clips.
- The vocabulary change, its reference cases and `golden/CHANGES.md` row, and the prompt and schema text.
- Two original example characters (a rabbit and a robot) as test rigs and gallery examples.

**Boundary changes** (each amended in the constitution in the same change):

1. *Principle III exception*: in creative mode, shapes of a declared, sha256-pinned rig asset keep the rig's own
   colours, as image assets keep theirs; outside creative mode every rig colour resolves to its palette role.
   Decided by the maintainer on 2026-12-20.
2. *Principle IV*: a `rig` layer may name a declared rig asset; a rig file, like a bitmap, is never named by path or
   URL and is supplied by the host, never read by `draw`.
3. *Scope baseline, command-line renderer*: the renderer also loads the rig files a spec declares (`<id>.json`
   beside the spec or in `--assets`), checked by sha256 before rendering.

No new primitive, runtime dependency, external service or platform.

### Out of scope

- **Changing `host`, `bot` or `cel`**: they keep their drawing and reference frames; any change is a normal `rig`
  change with its own reference log entry.
- **Bitmap and AI-generated characters**: held by the puppet plugin (item 038, `Animspec/puppet`).
- **Pixel characters**: held by `sprite` and `stickman`.
- **Grouping separate layers**: held by item 039 (group layer).
- **Four-legged, winged or other non-biped control sets, attachments and lag chains**: a later step (Issues #254,
  #255); a non-biped rig maps only the controls it has.
- **Contact between characters** (a hand on another's shoulder, passing an object, looking at a moving target):
  needs attachments across layers, Issue #254, a later step.
- **A per-character speech track**: the signal has one loudness; turn-taking uses clips. A speaking-window param is
  a later option if clips prove clumsy.
- **Gradients, textures and filters inside rig files**: shapes are flat colours.
- **Writing rig files for users**: models and people write them; animspec-skills may offer a builder later.

### External dependencies

- None. Vector paths are drawn by the pinned `@napi-rs/canvas`, already the only runtime dependency.

### Non-negotiable constraints

- **Principle I**: every frame is a closed form of the spec, the signal and the seed; parsing a rig is pure.
- **Principle II**: the new params are registry params with types, bounds and defaults; prompt and schema stay
  generated.
- **Principle III**: CPU software rasteriser only; palette roles outside creative mode; `draw` does no file access.
- **Principle IV**: rig files are untrusted data, sanitised with caps, never executed.
- **Principle V**: no existing reference frame moves; the vocabulary version is bumped.
- **Principle VI**: `npm run verify` covers the new cases and the malformed-rig set offline.
- **Budget**: 3,000 counted operations and 50 ms per frame at 1920 × 1080 for a rig at every cap.

## Assumptions

- A rig file is supplied by the host like an image asset (decoded by the host, keyed by asset id), so the spec
  itself stays within the existing param rules (numbers, enums, short strings).
- The blink interval and the mouth thresholds follow the built-in rigs' behaviour, adjusted only where a rig needs
  discrete mouth shapes.
- Shapes use flat colours; gradients are out of scope.
- The shared controls cover a standing biped; other bodies (four legs, wings) are a later step and may map only
  some controls.
- The vector path data follows the common SVG path syntax, which models already write well.
- The research engine in `research/040-vector-rig/` is evidence, not the implementation; the core design may
  differ in naming and caps.
