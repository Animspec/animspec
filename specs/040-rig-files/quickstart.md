# Quickstart: check spec 040 end to end

Prerequisites: the branch built (`npm run build`), Node 22.

1. **Two characters, one motion** (SC-001, SC-002): render `examples/rigs/rabbit.json` and
   `examples/rigs/robot.json` specs (identical except `rigAsset`) for 120 frames with a speech signal:
   `animspec render <spec> --signal <track> --creative --png <dir>`. Expect the right arm waving, the head tilting,
   at least one blink and at least two mouth shapes in each; a second render gives identical files.
2. **Frames alone** (SC-003): render `--start 100 --end 120` and compare with frames 100–119 of the full render.
3. **Budget** (SC-004): `npm run verify` includes the cap-sized rig case: at most 3,000 operations and 50 ms.
4. **Malformed rigs** (SC-005): `npm run verify` renders the malformed set (at least 10 files) without throwing and
   checks each reported problem.
5. **Palette** (SC-006): render the rabbit without `--creative`; the palette gate passes.
6. **Built-ins unchanged** (SC-007): `npm run verify` matches every existing `rig@*` reference hash.
7. **Two characters** (SC-009): render `examples/rigs/dialogue.json` (rabbit left, robot right and mirrored, two
   speaking turns as clips) for 120 frames twice: identical; in frames 0–59 only the rabbit's mouth moves, in
   60–119 only the robot's; `npm run verify` includes the scene in the whole-composition budget.
8. **A model writes one** (SC-008): give a model only `docs/rig-files.md` and `rigFileSchema()`, ask for a third
   original character; render it; record the attempt count in the PR.
