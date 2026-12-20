# Contract: the `@animspec/puppet` module

## Default export

```ts
import type { Plugin } from "animspec";
const puppet: Plugin = {
  id: "puppet",
  version: "<package version>",   // matched exactly against a spec's declaration
  licence: "Apache-2.0",
  primitives: [/* mesh */],        // one PrimitiveDef, type "mesh"
};
export default puppet;
```

- Loadable by `animspec render spec.json --plugin <path>` and `animspec verify-plugin <path>`, and by hosts with
  `registerPlugin(puppet)`.
- Peer dependency: `animspec` >= 1.0.0 < 2. No other runtime dependency; the off-screen canvas comes from the
  `@napi-rs/canvas` that `animspec` installs (research R2).
- No file, network, clock or ambient randomness while drawing; randomness, if any, from `dctx.layerSeed`.

## Spec usage

```jsonc
{
  "assets":  { "hero": { "sha256": "<64 hex>", "width": 1024, "height": 2048 } },
  "plugins": { "puppet": { "version": "0.1.0" } },
  "layers": [{
    "type": "ext:puppet/mesh", "asset": "hero", "x": 0.5, "y": 0.55, "size": 0.9,
    "bones": "spine 0.5 0.62 0.5 0.38 0.18 -;neck 0.5 0.38 0.5 0.3 0.08 spine;head 0.5 0.3 0.5 0.12 0.14 neck;arm 0.62 0.36 0.74 0.5 0.045 spine;fore 0.74 0.5 0.8 0.64 0.04 arm",
    "sway": 0.4, "sway2": 0.9, "swayFrom": 0.62,
    "bind": { "r3": { "from": "osc", "wave": "sine", "period": 3, "out": [-55, 5] }, "r2": { "from": "band:2", "out": [-4, 4] } }
  }]
}
```

## Versioning

- Semantic versioning. Removing or narrowing a param, or changing what a param value draws, is a major version;
  adding a param with a default that keeps old output is a minor version. Specs pin the exact version, so old
  specs keep rendering with the version they declared (constitution Principle V, applied to the plugin).
