# Quickstart: validating the puppet mesh plugin

Run in a checkout of `Animspec/puppet` with Node 22. Each step names the spec criterion it proves.

## Prerequisites

- `npm ci` (installs `animspec` >= 1.0.0 as a peer and dev dependency).
- A test character image committed under `fixtures/` with its sha256, for example a painted full-body figure at
  1024 × 2048 (any original art; not a recognisable existing character).

## 1. The verifier passes (SC-004, User Story 3)

```sh
npm run build
npx animspec verify-plugin ./dist/index.js
```

Expected: exit 0, with purity, palette, reactivity, budget and determinism all passed.

## 2. Repeat renders are byte-identical (SC-002, User Story 1)

```sh
npx animspec render fixtures/five-bones.json --signal fixtures/t.asft --plugin ./dist/index.js \
  --assets fixtures/ --start 0 --end 59 --png /tmp/a
npx animspec render fixtures/five-bones.json --signal fixtures/t.asft --plugin ./dist/index.js \
  --assets fixtures/ --start 0 --end 59 --png /tmp/b
```

Expected: every frame's hash matches between `/tmp/a` and `/tmp/b` (the repository's `npm run verify` does this).

## 3. Frames render alone (SC-003)

Render `--start 100 --end 120` on its own and compare it with the same frames from a full `--start 0 --end 179` render.

Expected: byte-identical.

## 4. No seams (SC-001)

Render the five-bone, 16 × 28 fixture at 1280 × 720 over a contrasting background for 180 frames.

Expected: the seam probe finds no background-coloured pixel inside the bent image's outline in any frame.

## 5. Budget (SC-005)

`verify-plugin` reports the operation count for the default layer; the repository's verify also measures the
densest mesh (32 × 44) in creative mode.

Expected: at most 3,000 operations in both.

## 6. Malformed input never fails a frame (FR-014)

Render with a missing asset id, an empty bones string, a bone whose parent comes later, and nine bones.

Expected: no error; nothing drawn, or the image drawn undistorted, or the ninth bone ignored.

## 7. The documentation (SC/FR-016, User Story 4)

In the animspec repository, `docs/user-guide.md` "Plugins" describes the sixth draw argument
([contracts/plugin-docs.md](contracts/plugin-docs.md)).
