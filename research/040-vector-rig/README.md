# Research: a vector character from parts (roadmap item 040)

![The same character as one bent picture, as vector parts, and as vector parts in palette mode](side-by-side.gif)

An experiment, not a primitive: can a finished-looking character be drawn from vector parts on a skeleton inside
animspec's limits? `plugin.mjs` is a throwaway animspec plugin (`ext:vecspike/character`) with one hard-coded,
original character; `hello.json` animates it. Built 2026-12-20 to inform a spec for item 040 and the parts proposals
(#251 draw order, #252 swap slots, #254 attachments). Decision recorded at the same time: animspec characters are
vector by default; the puppet mesh plugin (Animspec/puppet) is for bitmap art such as AI-generated images.

## Result

| Measured with `animspec verify-plugin` | Vector parts | Limit |
|---|---|---|
| Drawing operations per frame (default layer, 1920 × 1080) | 108 | 3,000 |
| Time per frame | 1.8 ms (laptop) | 50 ms |
| Determinism, palette, budget, reactivity, purity | pass | |

What it does, all as a closed form of time and the signal (any frame renders alone):

- **Skeleton**: hip, spine (lean, breathing stretch), neck, head (tilt), and per arm upper arm, forearm and hand,
  each a rotation in degrees, positive clockwise (the puppet's convention).
- **Draw order**: shoes, back hair, skirt, bodice, head, arms, front hair. The raised arm passes in front of the
  back hair; two locks hang in front of the shoulders.
- **Swap shapes**: the mouth is a smile when closed and a lip shape with teeth and tongue when open, driven by the
  signal level; the eyes blink every 3.7 s; the brows lift with the mouth.
- **Secondary motion**: hair strands, the hair's edge and the skirt's hem wave with per-point phase; the hair
  counter-rotates against the head tilt so it hangs.
- **Seamless joints**: each limb's parts are drawn outlines first, fills second, so elbows, wrists and fingers join
  without seams.
- **Palette mode**: outside creative mode, fills become `bg`, outlines `fg`, eyes and mouth `accent`: clean line
  art that passes the palette check.

Compared with the puppet mesh on the same character and motion (left in the GIF): no smear under the raised arm,
true overlap, a face that blinks and talks, crisp at any size.

## Any character from a rig file (the requirement: a model can draw whatever it wants)

![Two different characters from rig files, same engine and motion](rigs.gif)

The first experiment hard-coded its character. `rig.mjs` is a second, generic engine (`ext:rigspike/character`)
that draws any character described as data in `rigs/<name>.json`, and supplies the motion every rig shares:

- **Parts** are SVG path strings drawn in the character's rest pose, each naming the bone it hangs from, a draw
  order (`z`), a colour name and an outline width.
- **Bones** are pivot points with a parent; a bone can take a named control from the spec (`armR`, `foreR`,
  `handR`, `armL`, `foreL`, `handL`, `head`, `lean`, `legR`, `legL`), a rest angle, sway (degrees and phase) or the
  breathing stretch.
- **Swap slots**: parts tagged `slot: "eyes"` (`open`/`closed`) blink every 3.7 s; `slot: "mouth"` (`0`, `1`, `2`)
  follow the signal level.
- **Groups**: parts sharing a `group` are drawn outlines first, fills second, so joints merge.
- **Colours** map a name to a creative colour and a palette role, so every rig passes the palette check.
- **Validation**: at most 32 bones and 600 parts, path data at most 6,000 characters; a bone with an unknown
  parent, a part on an unknown bone or a path that does not parse is skipped, never fatal. Nothing in a rig runs.

Two original characters, written as rig files with no change to the engine:

| Rig | What it is | Parts | Measured |
|---|---|---|---|
| `clover` | a plump ginger-and-cream rabbit: one floppy ear, freckles, teal scarf, mitten paws, tail | 44 | 66 ops, 1.8 ms (verifier default layer) |
| `tinker` | a teal robot: screen face with glowing eyes and LED mouth, antenna, claw hands | 35 | about 60 ops |

Both play `clover.json` / `tinker.json`, which differ only in the `rig` name: the same controls wave, tilt and
breathe both bodies. The floppy ear is a bone with a rest angle; the antenna, tail and scarf end are bones with
sway.

Where it strains, for the spec to settle: a body unlike a standing biped (four legs, wings, a tail that matters)
needs controls the shared set does not have; slots are fixed to eyes and mouth; colours are flat (no gradients).

## What a spec for 040 still has to decide

- **The rig format.** `rig.mjs` shows one that works (rest-pose SVG parts, pivot bones, named controls, slots,
  groups, colour roles). A spec has to fix it, version it, and decide how a spec refers to a rig: probably as a
  declared asset with a sha256, like images (the rig-file idea, #253), since spec strings are short. This spike
  reads rigs from a folder next to the engine, which is not how a real host would supply them.
- **The shared controls.** Enough for a standing biped; other bodies need more.
- **Where it lives.** New `rig` values in core (item 040, an enum change: a maintainer decision) or a plugin.
- **Roles.** Which palette roles a filled rig uses (item 040 mentions fg, fg2 and bg fallbacks).

## Reproduce

```sh
cd research/040-vector-rig
npx animspec verify-plugin ./plugin.mjs --json
npx animspec render hello.json --signal <any .asft> --creative --plugin ./plugin.mjs \
  --width 720 --height 720 --start 0 --end 120 --png out/
```

The left panel of the GIF was rendered from Animspec/puppet's `examples/drawn/hello.json`.

## Outcome

Shipped in core as spec 040 (vocabulary 34) in `src/rigFile.ts`: the `rig` primitive draws rig files declared as assets. The format,
controls and limits are in [docs/rig-files.md](../../docs/rig-files.md); the example characters are in
[examples/rigs](../../examples/rigs). This folder stays as the record of the spike.
