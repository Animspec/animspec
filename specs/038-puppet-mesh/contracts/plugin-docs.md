# Contract: the animspec documentation change

The only change in the animspec repository besides this spec (spec FR-016).

- **File**: `docs/user-guide.md`, section "Plugins" (`#### Plugins`, line 397).
- **Add**: a bullet "What `draw` receives" stating that `draw(ctx, dims, frame, layer, palette, dctx)` gets the
  draw context as its sixth argument, with:
  - `dctx.assets`: the host's decoded bitmaps keyed by asset id (spec 022); absent when the host supplies none, and
    any id may be missing, so a plugin must return without drawing when its asset is absent;
  - `dctx.creative`: creative mode; outside it, draw palette colours only (copy an asset's own colours only in
    creative mode, as `image` does);
  - `dctx.layerSeed`: the per-layer seed (already documented under Randomness);
  - `dctx.pixel` and `dctx.profile`: pixel mode and the palette profile, for plugins that honour them.
- **Example** (at most six lines): read `dctx.assets?.[id]`, return when it is missing, draw it.
- **Not changed**: any code, the public types, generated site files (`user-guide.md` is hand-written, so
  `site:check` is unaffected).
