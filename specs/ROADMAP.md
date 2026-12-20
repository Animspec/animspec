# Spec Roadmap

Which feature specs the project needs, in what order, and what each one waits on. Product
intent lives in the "AnimSpec Core — PRD"; this file only maps it onto specs. Update it when a
spec is written, shipped, or re-ordered.

Last updated: 2026-12-20 (spec status moved to `.specify/memory/roadmap.md`)

## Milestones and their gates

| Milestone | Goal | Gate to pass before the next one |
| --- | --- | --- |
| M0 Extract | Code copied in, determinism gate slimmed, missing gates added | All 29 primitives pass every gate; open-source decision recorded |
| M1 Go public | Name, licence, contribution rules, gallery, npm package | The private product renders from the package with identical hashes |
| M2 50 primitives | Data-viz and text categories, first outside contributions, tiers enforced | LLM spec quality holds at 50 primitives |
| M3 v1.0 | Characters that move and talk: the stickman's motion exported for callers' own figures (spec 034), a stable public surface and spec format | Reached in 1.0.0 (2026-12-07); from here a breaking change is a major version |
| M4 100 primitives | 100 primitives, kits re-tuned, spec format freeze reviewed | None; growth stays open after |

v1.0 was redefined on 2026-12-07: it marks characters that move and talk (animspec exports the motion; the
animspec-skills face and body builders draw on it) and a stable surface, not a primitive count. The figure of
100 primitives moved to M4 and is a horizon, not a quota. A primitive is added only
when it passes the new-primitive rule and the gates; the count follows from that.

## Specs

Status for every spec now lives in [`.specify/memory/roadmap.md`](../.specify/memory/roadmap.md), in the format
`spec status` reads (one `### NNN — Title [status: …]` item per spec, with its spec folder, the issues it addresses
and the release that shipped it). This file keeps the milestones, the v1.0 definition, the notes on each spec, the
planned clusters and the history. The unnumbered rows that used to sit here are items 035 (primitive batches),
036 (legacy-tier drill, #94) and 037 (kit re-tuning and spec format freeze review).

### Notes on each

- **002 Reference frames match on every machine.** Decided 2026-10-01: frames are byte-identical on
  machines with the same processor type, with one reference set per type, and within a small
  stated tolerance across types. Text is drawn with a font shipped in the library. Evidence is in
  [002 investigation](002-cross-machine-frames/investigation.md). It also adds an optional
  `font` field to the spec format, and re-records `led` and `sprite` from validated default
  layers.
- **003 Vocabulary version and tiers.** Decided 2026-10-01: the extended tier is public and
  lives in this repository. The spec format already has one optional field added outside the
  vocabulary, the `font` choice from 002; the vocabulary version is the second. Each spec records the vocabulary version it was written
  against; primitives carry a tier (core, extended, contrib, legacy); a replaced primitive keeps
  rendering identically for specs that use it. The PRD lists tier enforcement under M2. It is
  scheduled earlier here because the version field is part of the spec format: adding it after
  the package is public leaves every already-saved spec without one.
- **004 Publishable npm package.** A built package the private product can depend on. Covers the
  package entry points, bundling the icon library so it works from any folder (delivered
  by 001: icon bitmaps are pre-generated data, and the library no longer reads files), and removing the leftover types that belong to the application the code came from. It also removes the full-registry default from `buildVocabPrompt()` and `buildJsonSchema()`, so anything shown to a model must be built from a selection (deferred from 003, research.md R10).
- **005 Go-public readiness.** CONTRIBUTING with the new-primitive rule and style rubric, code of
  conduct, a primitive proposal issue template, the `good first primitive` label, the CLA text
  and sign-up bot, a security policy (`SECURITY.md`), public build triggers with code and secret
  scanning, and the gallery with reference thumbnails.
- **006 Community pages site.** A GitHub Pages site built with VitePress, rooted at `docs/`: a home
  page with the promise and the install, a gallery page generated from the registry (so it cannot
  drift, the same principle as the committed gallery), a contribute page surfacing the 005
  contribution path, and the repository's own markdown documentation rendered as pages from the
  same files. VitePress is a devDependency chosen over a hand-rolled site. Deploy is a separate,
  paths-filtered workflow; verify stays untouched. The site, GitHub Pages and the VitePress
  dependency are a boundary change under Principle VII: the constitution baseline is amended in
  the same change that ships it.
- **007 Copilot primitive agent.** Lets the GitHub Copilot coding agent turn an accepted primitive
  proposal into a complete, reviewable pull request: one registry entry at tier `contrib` plus every
  generated output the pipeline needs, behind one green `npm run verify`. A maintainer's assignment is the
  only trigger, issue text is untrusted data, the new-primitive rule is enforced before any code is written,
  and the maintainer who assigns is the signer of record for the licence check. A boundary change under
  Principle VII (a new external service and a new kind of contributor), so the baseline is amended in the
  same change that ships it.
- **008 SignalFrame track format.** A documented, versioned on-disk format for a whole
  `SignalFrame` sequence (header + fixed-stride float64 records + a sparse NDJSON sidecar for
  `labels`/`coords`, with `index`/`t` derived). Ships a byte-level codec
  (`encodeSignalTrack` / `decodeSignalTrack`) exported from the public surface, with file I/O
  left to the caller so `src/` stays free of file imports. A boundary change under Principle VII
  (a new kind of export), so the baseline is amended in the same change. The command-line renderer
  (010) and Motion Studio both consume this format.
- **009 Caption params.** Four optional params on the `caption` primitive — `case`, `box`,
  `position`, `maxLines` — with defaults that reproduce today's frames byte-for-byte, plus the
  `palette.bg`/`palette.fg` fix the issue flagged. A vocabulary change (no boundary change), so the
  version rises and the generated vocabulary/site files are regenerated; no golden hash moves.
- **010 Command-line renderer.** `animspec render <spec.json> --signal <track.asft>`
  renders any half-open frame range to raw RGBA on stdout or a PNG folder, with JSON
  progress/drop/manifest lines on stderr and stable exit codes — the bytes a chunk
  produces are identical to those frames inside a full render. The command lives outside
  `src/` (the purity scan is never narrowed), imports only the public surface, and is
  checked by `verify:cli`. Writing image frames moved from held-by-the-caller into scope
  through spec 010's named boundary change (baseline amended to 2.11.0); video encoding
  stays with the caller — raw stdout is the encoder hand-off. Consumes the 008/011 track
  format with the per-frame reader.
- **011 SignalFrame per-frame reader.** Random access to one frame of an `.asft` track without
  decoding the whole file, a committed byte-level fixture a foreign-language writer is tested
  against, and the sidecar unknown-field rule stated plainly (v1 readers ignore unknown fields).
  The on-disk format is unchanged; a boundary change under Principle VII (a new kind of public
  export), so the baseline is amended in the same change that ships it.
- **012 type-reveal primitive.** A single primitive taken through Spec Kit by maintainer
  decision, to settle its text-sequencing contract (word or line reveal on a frame count, an
  accent emphasis span). A vocabulary change; no golden hash moved.
- **013 Per-layer signal bindings.** An optional per-layer `bind` map drives any numeric param
  from a SignalFrame feature (`amplitude`, `energy`, `band:<n>`, a seeded `osc`; 015 added
  `viseme` and `beat`), clamped to the param's bounds. A contract change under Principle VII;
  the baseline's "The format" entry was amended.
- **014 Camera moves and layer parallax.** A spec-level `camera` (static, pan, zoom, push,
  parallax) with per-layer `depth`, as a closed-form transform of the frame index, so chunked
  renders stay identical. A contract change; "The format" entry was amended. Spec 016 amends it.
- **015 SignalFrame viseme and beat.** Optional `viseme` (mouth shape 0..14) and `beat` (onset
  0..1) on `SignalFrame`, carried by an optional ASFT extras chunk, and usable as bind sources.
  The track format stays version 1.
- **016 Camera shake and wider camera range** (0.5.0). An optional `camera.shake` (`amp`,
  `freq`), closed-form and seeded so chunked renders still match, scaled by layer `depth` under
  parallax and skipped entirely when absent; and `from`/`to` `x`/`y` beyond 0..1 (from #111).
  Amends 014's contract. A format change with a MINOR constitution amendment; no frame moves.
- **017 Transparent background** (0.5.0). `background: "transparent"`, with PNG output that
  keeps alpha. Must decide the foreground colour, how the palette gate treats alpha (001's rule
  assumes an opaque background) and how the command-line renderer writes it (010). A format
  change with a MINOR constitution amendment; existing frames do not move.
- **007 trial.** The Copilot agent trial (T017 to T021, issues #15 to #19) is scheduled for
  November 2026.
- **Primitive batches.** A batch spec sets the targets and acceptance bar for one category.
  Individual primitives go through the vetting pipeline, not a full spec each. Data-viz first
  (no data-viz category yet, 20 targeted), then text and numerals (8 text primitives as of
  0.4.0, 20 targeted). Numbered when written, so the number does not collide with the specs above.

## Planned work after 0.5.0

Each cluster needs the decision or amendment in its row before a spec is written. Issues
carry a comment naming their blocker.

| Cluster | Issues | Blocked on |
| --- | --- | --- |
| Image assets | #108, #109 (spec 022; #113 closed as a duplicate), then #110 | decided 2026-10-24: digest-pinned assets, a per-layer `colour: asset\|palette`; spec 022 amends Principles III and IV (MAJOR). Next |
| Finish chain | #90 (closed) | decided 2026-10-24: owned by Motion Studio (the private product); animspec's contract ends at the composed frame, and post-process effects stay out of scope |
| Palette roles | #103 (spec 020), then #97 (spec 019) | resolved by spec 020, which amends Principle III to palette roles; 019 reuses the contract |
| Plugin slot | #92 (spec 024, in progress) | a boundary change (a new kind of public surface); reuses spec 022's asset record; drafted against Motion Studio's plugin host |
| Clip sequences | #91 (spec 025, in progress) | nothing; needs its own spec. Target of the Director layer's shot list; transitions must stay composition, not post-process |
| Pixel mode | the rest of #111 | resolved by spec 026 (0.9.0) for six primitives; more primitives join one by one, if asked for |
| Legacy-tier drill and version pinning | #94; amends 003 | nothing; maintainer work |
| Retro style profiles | #102 to #107 | #103 shipped (020), #107's look covered natively (021), #105 and #106 as documented profiles with the arcade HUD (027), #102 and #104 as palette profiles (028); the CRT finish is Motion Studio's (#90) |

## Findings to schedule

Found while planning 001 and deliberately left out of it. Both are now resolved; none is
waiting for a home. Details are in [001 research](001-primitive-vetting-gates/research.md).

| Finding | Risk | Suggested home |
| --- | --- | --- |
| **Resolved by spec 002.** Golden hashes recorded on the reference laptop (macOS, arm64) do not match on the Linux x64 build machine. Measured cause: text uses whatever font the machine has, and x64 processors round soft edges differently from arm64 by at most 5 out of 255 per channel. The operating system itself makes no difference. | Broke the core promise as written ("byte-identical on every machine"). The promise is now stated per processor type with a checked cross-type tolerance, text uses shipped fonts, and the build machine passes. | [Spec 002](002-cross-machine-frames/spec.md) |
| **Resolved by spec 002.** Golden reference cases rendered an unvalidated `{ type }` layer, which skips defaults. `led` and `sprite` therefore had reference hashes for behaviour a validated spec never produces. | Reference cases now render validated default layers; the two primitives were re-recorded with no rendering change | [Spec 002](002-cross-machine-frames/spec.md) |

## Not specs in this repository

- Recording the open-source decision, the LLM vocabulary-scaling evaluation, and switching the
  private product to the published package all happen in the private project.
- Public name, CLA wording, and the legal review are decisions, not features.

## Open decisions that block specs

The public name (`animspec`) and the legal review of the licence and CLA are decided. The
remaining decisions are the blockers in "Planned work after 0.5.0" above.
