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

## What a spec for 040 still has to decide

- **How a rig is described.** This experiment hard-codes its shapes in code. A real rig needs a description of
  parts, the bone each hangs from, draw order and swap slots (mouths, eyes), which is the rig-file idea (#253),
  and a way to keep it within the spec rules (numbers, enums, short strings).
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
