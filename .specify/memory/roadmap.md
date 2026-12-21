<!--
SYNC IMPACT REPORT
==================
Version change: 1.4.2 → 1.4.3
Bump rationale: PATCH — a status transition on an existing entry, with a note.

Changes this revision:
  - 040: status in-progress → implemented (released in animspec 1.1.0, 2026-12-20; PRs #266, #267, #268); note appended

Specs affected: 040
Open questions added/resolved: none

Notes: 1.4.2 marked 040 in-progress; 1.4.1 marked 040 specced; 1.4.0 rewrote 040 as rig files in core and removed its dependency on 039; 1.3.1 marked 038 specced; 1.3.0 added 040; 1.2.0 added 039 and made 037 depend on it; 1.1.1 linked Issue #247 to 035; 1.1.0 added 038; 1.0.0 added this report and the Version footer.
-->

# animspec roadmap

Which feature specs the project has and needs, their status, and the issues they address. Product intent lives in the
"AnimSpec Core — PRD"; milestones, the v1.0 definition and design history stay in `specs/ROADMAP.md`. Read by `spec status`.
Statuses follow the spec-status vocabulary. `implemented` here means released in the CHANGELOG version named in Notes;
`verified` records the maintainer's decision and its evidence in Notes.

## Planned Specs

### 001 — Complete the primitive vetting gates [status: verified]
- Description: Every primitive passes the four vetting gates; 0.4.0 added the whole-composition budget gate.
- Outcome: Released in 0.1.2.
- Scope: As written in specs/001-primitive-vetting-gates/spec.md.
- Spec dir: specs/001-primitive-vetting-gates
- Notes: Evidence: CHANGELOG.md:423 (0.1.2); code scripts/verify-gates.ts. Verified 2026-12-20 on a maintainer decision: shipped in animspec 1.0.0 on npm, and `npm run verify` passes on main at e135bba. 0.1.2 is not on the npm registry (0.1.1 and 0.1.3 are).

### 002 — Reference frames match on every machine [status: verified]
- Description: Shipped fonts, a reference set per processor type and a checked cross-type tolerance.
- Outcome: Released in 0.1.2.
- Scope: As written in specs/002-cross-machine-frames/spec.md.
- Spec dir: specs/002-cross-machine-frames
- Notes: Evidence: CHANGELOG.md:423 (0.1.2); code golden/arm64, golden/x64, src/fonts/index.ts. Builds on 001. Verified 2026-12-20 on a maintainer decision: shipped in animspec 1.0.0 on npm, and `npm run verify` passes on main at e135bba. 0.1.2 is not on the npm registry (0.1.1 and 0.1.3 are).

### 003 — Vocabulary version and tiers [status: verified]
- Description: Every spec records a vocabulary version; primitives carry a tier checked by the registry gate.
- Outcome: Released in 0.1.2.
- Scope: As written in specs/003-vocab-version-tiers/spec.md.
- Spec dir: specs/003-vocab-version-tiers
- Notes: Evidence: CHANGELOG.md:423 (0.1.2); code src/primitives/registry.ts:109, src/primitives/registry.ts:517. Verified 2026-12-20 on a maintainer decision: shipped in animspec 1.0.0 on npm, and `npm run verify` passes on main at e135bba. 0.1.2 is not on the npm registry (0.1.1 and 0.1.3 are).

### 004 — Publishable npm package [status: verified]
- Description: The library builds to the installable `animspec` package that reproduces the golden hashes.
- Outcome: Released in 0.1.2.
- Scope: As written in specs/004-publishable-npm-package/spec.md.
- Spec dir: specs/004-publishable-npm-package
- Notes: Evidence: CHANGELOG.md:423 (0.1.2); code package.json:2, scripts/verify-package.ts. Builds on 002. Verified 2026-12-20 on a maintainer decision: shipped in animspec 1.0.0 on npm, and `npm run verify` passes on main at e135bba. 0.1.2 is not on the npm registry (0.1.1 and 0.1.3 are).

### 005 — Go-public readiness [status: verified]
- Description: Contribution rules, CLA gate, security policy, CI and the gallery; the repository is public.
- Outcome: Released in 0.1.2.
- Scope: As written in specs/005-go-public-readiness/spec.md.
- Spec dir: specs/005-go-public-readiness
- Notes: Evidence: CHANGELOG.md:423 (0.1.2); code CONTRIBUTING.md, CLA.md, SECURITY.md, .github/workflows/verify.yml. Builds on 004. Verified 2026-12-20 on a maintainer decision: shipped in animspec 1.0.0 on npm, and `npm run verify` passes on main at e135bba. 0.1.2 is not on the npm registry (0.1.1 and 0.1.3 are).

### 006 — Community pages site [status: verified]
- Description: A VitePress site on GitHub Pages with the promise, gallery and contribution path.
- Outcome: Released in 0.1.2.
- Scope: As written in specs/006-community-pages/spec.md.
- Spec dir: specs/006-community-pages
- Notes: Evidence: CHANGELOG.md:423 (0.1.2); code docs/.vitepress/config.mts, .github/workflows/site.yml. Builds on 005. Verified 2026-12-20 on a maintainer decision: shipped in animspec 1.0.0 on npm, and `npm run verify` passes on main at e135bba. 0.1.2 is not on the npm registry (0.1.1 and 0.1.3 are).

### 007 — Copilot primitive agent [status: implemented]
- Description: Primitive proposals can be implemented by the coding agent inside a CI-guarded boundary.
- Outcome: Released in 0.2.0.
- Scope: As written in specs/007-copilot-primitive-agent/spec.md.
- Spec dir: specs/007-copilot-primitive-agent
- Addresses: [Issue #15](https://github.com/tosin2013/animspec/issues/15), [Issue #16](https://github.com/tosin2013/animspec/issues/16), [Issue #17](https://github.com/tosin2013/animspec/issues/17), [Issue #18](https://github.com/tosin2013/animspec/issues/18), [Issue #19](https://github.com/tosin2013/animspec/issues/19)
- Notes: Evidence: CHANGELOG.md:401 (0.2.0); code scripts/agent-pr-guard.ts, AGENTS.md, .github/skills/primitive-proposal/. Builds on 005. The trial (tasks T017 to T021; the trial issues in Addresses are still open) has not been run: tasks.md has 16 of 21 checked.

### 008 — SignalFrame track format [status: verified]
- Description: A documented, versioned on-disk format for a SignalFrame sequence with a round-trip gate.
- Outcome: Released in 0.2.0.
- Scope: As written in specs/008-signalframe-format/spec.md.
- Spec dir: specs/008-signalframe-format
- Notes: Evidence: CHANGELOG.md:401 (0.2.0); code src/index.ts:38 (encodeSignalTrack), scripts/verify-signalframe.ts. Verified 2026-12-20 on a maintainer decision: shipped in animspec 1.0.0 on npm, and `npm run verify` passes on main at e135bba.

### 009 — Caption params [status: verified]
- Description: Four optional caption params whose defaults keep existing frames byte-for-byte.
- Outcome: Released in 0.2.0.
- Scope: As written in specs/009-caption-params/spec.md.
- Spec dir: specs/009-caption-params
- Notes: Evidence: CHANGELOG.md:401 (0.2.0); code src/primitives/registry.ts:1745 (maxLines). Verified 2026-12-20 on a maintainer decision: shipped in animspec 1.0.0 on npm, and `npm run verify` passes on main at e135bba.

### 010 — Command-line renderer [status: verified]
- Description: `animspec render` renders a frame range of a spec and track to raw RGBA or PNGs.
- Outcome: Released in 0.2.0.
- Scope: As written in specs/010-command-line-renderer/spec.md.
- Spec dir: specs/010-command-line-renderer
- Addresses: [Issue #30](https://github.com/tosin2013/animspec/issues/30)
- Notes: Evidence: CHANGELOG.md:401 (0.2.0); code dist-cli/render.js, scripts/verify-cli.ts. Builds on 008. Verified 2026-12-20 on a maintainer decision: shipped in animspec 1.0.0 on npm, and `npm run verify` passes on main at e135bba.

### 011 — SignalFrame per-frame reader [status: verified]
- Description: Per-frame reads over any byte view, pinned by a committed conformance fixture.
- Outcome: Released in 0.2.0.
- Scope: As written in specs/011-signalframe-reader/spec.md.
- Spec dir: specs/011-signalframe-reader
- Addresses: [Issue #54](https://github.com/tosin2013/animspec/issues/54)
- Notes: Evidence: CHANGELOG.md:401 (0.2.0); code src/index.ts:41 (readSignalFrame), golden/signalframe/. Builds on 008. Verified 2026-12-20 on a maintainer decision: shipped in animspec 1.0.0 on npm, and `npm run verify` passes on main at e135bba.

### 012 — type-reveal primitive [status: verified]
- Description: The `type-reveal` primitive with an accent emphasis span.
- Outcome: Released in 0.2.0.
- Scope: As written in specs/012-type-reveal/spec.md.
- Spec dir: specs/012-type-reveal
- Addresses: [Issue #23](https://github.com/tosin2013/animspec/issues/23)
- Notes: Evidence: CHANGELOG.md:401 (0.2.0); code src/specValidator.ts:249. Verified 2026-12-20 on a maintainer decision: shipped in animspec 1.0.0 on npm, and `npm run verify` passes on main at e135bba.

### 013 — Per-layer signal bindings [status: verified]
- Description: A per-layer `bind` map drives any numeric param from a SignalFrame feature.
- Outcome: Released in 0.3.0.
- Scope: As written in specs/013-signal-bindings/spec.md.
- Spec dir: specs/013-signal-bindings
- Addresses: [Issue #71](https://github.com/tosin2013/animspec/issues/71)
- Notes: Evidence: CHANGELOG.md:387 (0.3.0); code src/specValidator.ts:196 (bind). Builds on 008. Verified 2026-12-20 on a maintainer decision: shipped in animspec 1.0.0 on npm, and `npm run verify` passes on main at e135bba.

### 014 — Camera moves and layer parallax [status: verified]
- Description: A spec-level camera (pan, zoom, push, parallax) with per-layer depth.
- Outcome: Released in 0.3.0.
- Scope: As written in specs/014-camera/spec.md.
- Spec dir: specs/014-camera
- Addresses: [Issue #73](https://github.com/tosin2013/animspec/issues/73)
- Notes: Evidence: CHANGELOG.md:387 (0.3.0); code src/specInterpreter.ts:86. Verified 2026-12-20 on a maintainer decision: shipped in animspec 1.0.0 on npm, and `npm run verify` passes on main at e135bba.

### 015 — SignalFrame viseme and beat [status: verified]
- Description: Optional viseme and beat fields that join the binding sources.
- Outcome: Released in 0.3.0.
- Scope: As written in specs/015-signalframe-viseme-beat/spec.md.
- Spec dir: specs/015-signalframe-viseme-beat
- Addresses: [Issue #72](https://github.com/tosin2013/animspec/issues/72)
- Notes: Evidence: CHANGELOG.md:387 (0.3.0); code src/types.ts:29, src/signalframe/index.ts:22. Builds on 008, 013. Verified 2026-12-20 on a maintainer decision: shipped in animspec 1.0.0 on npm, and `npm run verify` passes on main at e135bba.

### 016 — Camera shake and wider camera range [status: verified]
- Description: Camera shake and a wider camera range; amends 014.
- Outcome: Released in 0.5.0.
- Scope: As written in specs/016-camera-shake-range/spec.md.
- Spec dir: specs/016-camera-shake-range
- Addresses: [Issue #87](https://github.com/tosin2013/animspec/issues/87), [Issue #111](https://github.com/tosin2013/animspec/issues/111)
- Notes: Evidence: CHANGELOG.md:345 (0.5.0); code src/specInterpreter.ts:90, src/specValidator.ts:25. Builds on 014. Verified 2026-12-20 on a maintainer decision: shipped in animspec 1.0.0 on npm, and `npm run verify` passes on main at e135bba.

### 017 — Transparent background [status: verified]
- Description: `background: "transparent"`.
- Outcome: Released in 0.5.0.
- Scope: As written in specs/017-transparent-background/spec.md.
- Spec dir: specs/017-transparent-background
- Addresses: [Issue #100](https://github.com/tosin2013/animspec/issues/100)
- Notes: Evidence: CHANGELOG.md:345 (0.5.0); code src/specInterpreter.ts:18. Verified 2026-12-20 on a maintainer decision: shipped in animspec 1.0.0 on npm, and `npm run verify` passes on main at e135bba.

### 018 — Designed grid patterns [status: verified]
- Description: Designed per-cell patterns on grid and checker.
- Outcome: Released in 0.6.0.
- Scope: As written in specs/018-designed-grid-patterns/spec.md.
- Spec dir: specs/018-designed-grid-patterns
- Addresses: [Issue #96](https://github.com/tosin2013/animspec/issues/96), [Issue #101](https://github.com/tosin2013/animspec/issues/101)
- Notes: Evidence: CHANGELOG.md:330 (0.6.0); code src/primitives/registry.ts (grid, checker). Verified 2026-12-20 on a maintainer decision: shipped in animspec 1.0.0 on npm, and `npm run verify` passes on main at e135bba.

### 019 — Second tone [status: verified]
- Description: Pattern letter `b` draws the `fg2` role; reuses 020's roles contract.
- Outcome: Released in 0.7.0.
- Scope: As written in specs/019-second-tone/spec.md.
- Spec dir: specs/019-second-tone
- Addresses: [Issue #97](https://github.com/tosin2013/animspec/issues/97)
- Notes: Evidence: CHANGELOG.md:305 (0.7.0); code src/primitives/registry.ts:62 (FG2_ROLE). Builds on 020. Verified 2026-12-20 on a maintainer decision: shipped in animspec 1.0.0 on npm, and `npm run verify` passes on main at e135bba.

### 020 — Sprite palette roles [status: verified]
- Description: Principle III amended to palette roles, a spec-level roles map and sprite format v2.
- Outcome: Released in 0.7.0.
- Scope: As written in specs/020-sprite-palette-roles/spec.md.
- Spec dir: specs/020-sprite-palette-roles
- Addresses: [Issue #103](https://github.com/tosin2013/animspec/issues/103)
- Notes: Evidence: CHANGELOG.md:305 (0.7.0); code src/specValidator.ts:103 (roles). Verified 2026-12-20 on a maintainer decision: shipped in animspec 1.0.0 on npm, and `npm run verify` passes on main at e135bba.

### 021 — VGA dither scenes [status: verified]
- Description: The `dither` primitive, `caption.margin` and `pixelAspect`; post-process effects stay out (#90).
- Outcome: Released in 0.7.0.
- Scope: As written in specs/021-vga-dither/spec.md.
- Spec dir: specs/021-vga-dither
- Addresses: [Issue #107](https://github.com/tosin2013/animspec/issues/107)
- Notes: Evidence: CHANGELOG.md:305 (0.7.0); code src/specValidator.ts:255, src/specValidator.ts:124. #90 (finish chain) was closed as out of scope: owned by Motion Studio. Verified 2026-12-20 on a maintainer decision: shipped in animspec 1.0.0 on npm, and `npm run verify` passes on main at e135bba.

### 022 — Image assets [status: verified]
- Description: The `image` primitive with declared, digest-pinned assets.
- Outcome: Released in 0.8.0.
- Scope: As written in specs/022-image-assets/spec.md.
- Spec dir: specs/022-image-assets
- Addresses: [Issue #108](https://github.com/tosin2013/animspec/issues/108), [Issue #109](https://github.com/tosin2013/animspec/issues/109), [Issue #113](https://github.com/tosin2013/animspec/issues/113)
- Notes: Evidence: CHANGELOG.md:280 (0.8.0); code src/assets.ts, src/specValidator.ts:284. #113 was closed as a duplicate. Verified 2026-12-20 on a maintainer decision: shipped in animspec 1.0.0 on npm, and `npm run verify` passes on main at e135bba.

### 023 — Sprite sheets [status: verified]
- Description: Sprite-sheet params on `image`.
- Outcome: Released in 0.8.0.
- Scope: As written in specs/023-sprite-sheets/spec.md.
- Spec dir: specs/023-sprite-sheets
- Addresses: [Issue #110](https://github.com/tosin2013/animspec/issues/110)
- Notes: Evidence: CHANGELOG.md:280 (0.8.0); code src/primitives/registry.ts:1179 (sheetCols). Builds on 022. Verified 2026-12-20 on a maintainer decision: shipped in animspec 1.0.0 on npm, and `npm run verify` passes on main at e135bba.

### 024 — Plugin slot [status: verified]
- Description: `registerPlugin`, `ext:` layers and `verify-plugin`.
- Outcome: Released in 0.8.0.
- Scope: As written in specs/024-plugin-slot/spec.md.
- Spec dir: specs/024-plugin-slot
- Addresses: [Issue #92](https://github.com/tosin2013/animspec/issues/92)
- Notes: Evidence: CHANGELOG.md:280 (0.8.0); code src/plugins.ts, src/index.ts:28. Builds on 022. Verified 2026-12-20 on a maintainer decision: shipped in animspec 1.0.0 on npm, and `npm run verify` passes on main at e135bba.

### 025 — Clip sequences [status: verified]
- Description: A `sequence` of clips with cut, wipe, iris and fade transitions.
- Outcome: Released in 0.8.0.
- Scope: As written in specs/025-clip-sequences/spec.md.
- Spec dir: specs/025-clip-sequences
- Addresses: [Issue #91](https://github.com/tosin2013/animspec/issues/91)
- Notes: Evidence: CHANGELOG.md:280 (0.8.0); code src/specInterpreter.ts:47. Verified 2026-12-20 on a maintainer decision: shipped in animspec 1.0.0 on npm, and `npm run verify` passes on main at e135bba.

### 026 — Pixel mode and two-tone bars/rings [status: verified]
- Description: Spec-level whole-pixel rendering and `tone2` on bars and rings.
- Outcome: Released in 0.9.0.
- Scope: As written in specs/026-pixel-mode/spec.md.
- Spec dir: specs/026-pixel-mode
- Addresses: [Issue #111](https://github.com/tosin2013/animspec/issues/111), [Issue #158](https://github.com/tosin2013/animspec/issues/158), [Issue #159](https://github.com/tosin2013/animspec/issues/159)
- Notes: Evidence: CHANGELOG.md:225 (0.9.0); code src/specValidator.ts:137 (pixelMode). Verified 2026-12-20 on a maintainer decision: shipped in animspec 1.0.0 on npm, and `npm run verify` passes on main at e135bba.

### 027 — Arcade HUD [status: verified]
- Description: `versus-bars` and `hud-score`, data-bound from frame coords and labels.
- Outcome: Released in 0.9.0.
- Scope: As written in specs/027-arcade-hud/spec.md.
- Spec dir: specs/027-arcade-hud
- Addresses: [Issue #105](https://github.com/tosin2013/animspec/issues/105), [Issue #106](https://github.com/tosin2013/animspec/issues/106)
- Notes: Evidence: CHANGELOG.md:225 (0.9.0); code src/primitives/registry.ts:1328, src/primitives/registry.ts:2947. Verified 2026-12-20 on a maintainer decision: shipped in animspec 1.0.0 on npm, and `npm run verify` passes on main at e135bba.

### 028 — Palette profiles [status: verified]
- Description: Spec-level `profile` (`gameboy-dmg`, `genesis`) and profile-aware greys.
- Outcome: Released in 0.10.0.
- Scope: As written in specs/028-palette-profiles/spec.md.
- Spec dir: specs/028-palette-profiles
- Addresses: [Issue #102](https://github.com/tosin2013/animspec/issues/102), [Issue #104](https://github.com/tosin2013/animspec/issues/104)
- Notes: Evidence: CHANGELOG.md:198 (0.10.0); code src/specInterpreter.ts:37. Verified 2026-12-20 on a maintainer decision: shipped in animspec 1.0.0 on npm, and `npm run verify` passes on main at e135bba.

### 029 — Fighter, poses and variants [status: verified]
- Description: The `fighter` character with poses and a player-two palette variant.
- Outcome: Released in 0.10.0.
- Scope: As written in specs/029-fighter-poses/spec.md.
- Spec dir: specs/029-fighter-poses
- Notes: Evidence: CHANGELOG.md:198 (0.10.0); code src/primitives/sprites.ts:293. Builds on 020. Verified 2026-12-20 on a maintainer decision: shipped in animspec 1.0.0 on npm, and `npm run verify` passes on main at e135bba.

### 030 — Stickman, the default avatar [status: verified]
- Description: A core `stickman` primitive with actions, targets, speech and styles.
- Outcome: Released in 0.11.0.
- Scope: As written in specs/030-stickman-avatar/spec.md.
- Spec dir: specs/030-stickman-avatar
- Notes: Evidence: CHANGELOG.md:174 (0.11.0); code src/primitives/registry.ts:1955, src/primitives/stickman.ts. Verified 2026-12-20 on a maintainer decision: shipped in animspec 1.0.0 on npm, and `npm run verify` passes on main at e135bba.

### 031 — Stickman spin, bow and off-frame position [status: verified]
- Description: `bow` and `spin` actions and off-frame `x`; extends 030.
- Outcome: Released in 0.12.0.
- Scope: As written in specs/031-stickman-spin-bow/spec.md.
- Spec dir: specs/031-stickman-spin-bow
- Addresses: [Issue #179](https://github.com/tosin2013/animspec/issues/179), [Issue #182](https://github.com/tosin2013/animspec/issues/182)
- Notes: Evidence: CHANGELOG.md:145 (0.12.0); code src/primitives/stickman.ts:42. Builds on 030. Verified 2026-12-20 on a maintainer decision: shipped in animspec 1.0.0 on npm, and `npm run verify` passes on main at e135bba.

### 032 — Place anything [status: verified]
- Description: Placed and sized grids, x/y on centred primitives, rings and emitter params.
- Outcome: Released in 0.13.0.
- Scope: As written in specs/032-place-anything/spec.md.
- Spec dir: specs/032-place-anything
- Addresses: [Issue #205](https://github.com/tosin2013/animspec/issues/205), [Issue #204](https://github.com/tosin2013/animspec/issues/204), [Issue #197](https://github.com/tosin2013/animspec/issues/197), [Issue #172](https://github.com/tosin2013/animspec/issues/172), [Issue #195](https://github.com/tosin2013/animspec/issues/195), [Issue #198](https://github.com/tosin2013/animspec/issues/198)
- Notes: Evidence: CHANGELOG.md:124 (0.13.0); code src/primitives/registry.ts:792 (gap). Verified 2026-12-20 on a maintainer decision: shipped in animspec 1.0.0 on npm, and `npm run verify` passes on main at e135bba.

### 033 — Print-art styles [status: verified]
- Description: The `pop` profile, `halftone` and `burst`.
- Outcome: Released in 0.18.0.
- Scope: As written in specs/033-print-art/spec.md.
- Spec dir: specs/033-print-art
- Addresses: [Issue #143](https://github.com/tosin2013/animspec/issues/143)
- Notes: Evidence: CHANGELOG.md:26 (0.18.0); code src/specInterpreter.ts:38 (pop), src/primitives/registry.ts:1642 (burst). Builds on 028. Verified 2026-12-20 on a maintainer decision: shipped in animspec 1.0.0 on npm, and `npm run verify` passes on main at e135bba.

### 034 — Pose export [status: verified]
- Description: The stickman pose helpers on the public surface with no frame changes.
- Outcome: Released in 1.0.0.
- Scope: As written in specs/034-pose-export/spec.md.
- Spec dir: specs/034-pose-export
- Notes: Evidence: CHANGELOG.md:9 (1.0.0); code src/primitives/stickman.ts:128 (stickPose), src/index.ts:21. Builds on 030, 031. Verified 2026-12-20 on a maintainer decision: shipped in animspec 1.0.0 on npm, and `npm run verify` passes on main at e135bba.

### 035 — Primitive batches, one spec per category [status: planned]
- Description: A batch spec sets the targets and acceptance bar for one category (data-viz first, then text and numerals); individual primitives go through the vetting pipeline.
- Outcome: Categories reach their targets through accepted proposals.
- Scope: One batch spec per category; no spec is written yet.
- Addresses: [Issue #209](https://github.com/tosin2013/animspec/issues/209), [Issue #210](https://github.com/tosin2013/animspec/issues/210), [Issue #135](https://github.com/tosin2013/animspec/issues/135), [Issue #136](https://github.com/tosin2013/animspec/issues/136), [Issue #137](https://github.com/tosin2013/animspec/issues/137), [Issue #138](https://github.com/tosin2013/animspec/issues/138), [Issue #142](https://github.com/tosin2013/animspec/issues/142), [Issue #216](https://github.com/tosin2013/animspec/issues/216), [Issue #218](https://github.com/tosin2013/animspec/issues/218), [Issue #219](https://github.com/tosin2013/animspec/issues/219), [Issue #222](https://github.com/tosin2013/animspec/issues/222), [Issue #202](https://github.com/tosin2013/animspec/issues/202), [Issue #173](https://github.com/tosin2013/animspec/issues/173), [Issue #247](https://github.com/tosin2013/animspec/issues/247)
- Notes: The batch spec is not written; primitives were still accepted in 0.14.0 to 0.17.0 (CHANGELOG.md:98, :84, :65, :47). Open proposals #134, #140, #141, #144, #247 are candidates. Number reassigned from "—" in specs/ROADMAP.md; needs maintainer confirmation.

### 036 — Legacy-tier drill and version pinning [status: planned]
- Description: Exercise the legacy tier, version-pinned specs and outcome kits.
- Outcome: The legacy tier and version pinning are proven on a real primitive.
- Scope: Amends 003; maintainer work.
- Depends on: 003
- Addresses: [Issue #94](https://github.com/tosin2013/animspec/issues/94)
- Notes: From "Planned work after 0.5.0" in specs/ROADMAP.md. No spec yet.

### 037 — Kit re-tuning and spec format freeze review [status: planned]
- Description: Re-tune the kits and review freezing the spec format.
- Outcome: A reviewed decision on the spec format freeze (milestone M4).
- Scope: Kits and the spec format; no new primitives.
- Depends on: 039
- Addresses: [Issue #95](https://github.com/tosin2013/animspec/issues/95)
- Notes: specs/ROADMAP.md: "after the 50-primitive LLM evaluation" (#95). Not started.

### 038 — Puppet plugin (plugin tier) [status: specced]
- Description: A plugin-tier puppet that bends a declared image asset with bones (`ext:puppet/mesh` through the 024 plugin slot), with parts and draw order, swap slots, a rig file per character, bone attachments and lag chains.
- Outcome: Painted character art can act through a plugin, and repeat renders are byte-identical.
- Scope: The plugin and its proposals; documenting that plugins receive image assets through the sixth draw argument.
- Scope (out): Puppet or image warping in core, per the 2026-12-02 decision; core stays pen trace and vector.
- Spec dir: specs/038-puppet-mesh
- Depends on: 024
- Addresses: [Issue #250](https://github.com/tosin2013/animspec/issues/250), [Issue #251](https://github.com/tosin2013/animspec/issues/251), [Issue #252](https://github.com/tosin2013/animspec/issues/252), [Issue #253](https://github.com/tosin2013/animspec/issues/253), [Issue #254](https://github.com/tosin2013/animspec/issues/254), [Issue #255](https://github.com/tosin2013/animspec/issues/255)
- Notes: From the 2026-12-14 tests (prototype plugin of about 60 lines). Issue #255 is parked until a test shows frames 100–120 rendered alone match a full render; lag must be a pure function of the pose history. No spec yet.

### 039 — Group layer with a shared transform [status: planned]
- Description: A spec-level group beside `layers`, `sequence` and `camera`: one layer that holds child layers and applies one transform (x, y, scale, rotate, bindable) to all of them.
- Outcome: A multi-part character has a parent, so moving it means changing one transform, and two characters fit in one clip.
- Scope: The group field, how it counts toward the layer cap and the composition gate, and how it works with the camera. Fallback if full groups are too much: a parent id plus a raised layer cap for grouped layers.
- Addresses: [Issue #249](https://github.com/tosin2013/animspec/issues/249)
- Notes: Spec-format change; needs speckit. Found while drawing a seven-part character with a prototype `path` plugin (see Issue #247 on 035), which reached the 12-layer cap. Open: does a group count as one layer, and what is its cap on children. No spec yet.

### 040 — Vector characters from rig files [status: implemented]
- Description: The core `rig` primitive gains rig files: a character described as data (rest-pose SVG path parts on pivot bones, named controls, eyes and mouth swap slots, outline groups, colour names mapped to palette roles), declared in the spec as an asset with a sha256 like images, so a model can draw any vector character and animspec supplies the shared motion (pose, talking, blinking, sway, breathing). Superseded 2026-12-20: ~~Filled, role-coloured vector rigs. New `rig` values (for example a person, an animal and a robot) built from filled shapes in palette roles, with a fg/fg2/bg fallback; the existing `host`, `bot` and `cel` rigs stay as they are.~~
- Outcome: Any vector character a model writes as a rig file talks, blinks, moves and sways within the frame budget, with byte-identical repeat renders, and characters are vector by default. Superseded: ~~Character work starts from rigs that read as finished characters, without moving any existing reference frame.~~
- Scope: The rig-file format and its validation and caps; declaring a rig asset; the shared controls and slots; palette-role colours; the existing `host`, `bot` and `cel` rigs unchanged. Superseded: ~~Adding the new rig values with the existing controls (`mouthOpen`, `eyeOpen`, `headAngle`, `pose`, `drive`). Changing the default `rig` value is a later step: a vocabulary version bump with a golden/CHANGES.md row, after the new rigs are rendered from the weaker models used in testing.~~
- Scope (out): Changing `host`, `bot` or `cel` in place; bitmap characters (the puppet plugin, item 038); pixel `sprite` and `stickman`. Superseded: ~~Changing `host`, `bot` or `cel` in place; pixel `sprite` characters and `stickman` stay as style choices.~~
- Addresses: [Issue #248](https://github.com/tosin2013/animspec/issues/248), [Issue #253](https://github.com/tosin2013/animspec/issues/253)
- Spec dir: specs/040-rig-files
- Notes: An enum change on an existing primitive, so a maintainer decides (AGENTS.md) and may use speckit. Builds on the `path` primitive (Issue #247 on 035). No spec yet. Research 2026-12-20: research/040-vector-rig (vector parts spike, 108 ops and 1.8 ms at 1080p; rig-file engine with two original characters from data, 66 ops and 1.8 ms). Decided 2026-12-20: core, not a plugin; the dependency on 039 was removed (it was the only dependency): a rig file draws a whole character as one layer, and 039 stays for grouping separate layers. A maintainer decides (enum or param change on an existing primitive); speckit. Implemented 2026-12-20 in 1.1.0 (vocabulary 34): rig files in the core `rig` primitive, `flip`, examples/rigs (rabbit, robot, dialogue), docs/rig-files.md. Issue #253's puppet half (bone weights and image swap slots for painted characters) remains with item 038.
---

**Version**: 1.4.3 | **Ratified**: 2026-12-20 | **Last Amended**: 2026-12-20
