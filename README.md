# Color Garden 🌷

A browser recreation of the relaxing 3D color-by-number game **Color Garden – Build by Number**
(Hyper Mania / Playtika): tap numbered clay cubes to paint them into garden elements, layer by
layer, until each garden comes to life — then watch your garden city grow.

Everything is procedural: the low-poly props are built from Three.js primitives, the tile
numbers are canvas textures, and every sound is synthesized with WebAudio. No downloaded assets.

## Play

```sh
npm install
npm run dev        # open http://127.0.0.1:5173
```

- Pick a numbered color from the palette at the bottom.
- Tap (or drag across) matching numbered tiles to paint them.
- Finish a layer and the next one drops in — ground, then greenery, then trees, ducks, and houses.
- No timer, no failing. Finish the garden, enjoy the confetti, and unlock the next plot on the map.
- Progress (including mid-level) is saved in `localStorage`; the mute toggle persists too.

## Scripts

| command             | what it does                                  |
| ------------------- | --------------------------------------------- |
| `npm run dev`       | dev server                                    |
| `npm run build`     | typecheck + production build to `dist/`       |
| `npm run preview`   | serve the production build                    |
| `npm run typecheck` | `tsc --noEmit`                                |
| `npm run test:e2e`  | Playwright end-to-end suite (headless WebGL)  |

## Structure

- `src/level/levels/` — the five gardens, authored as ASCII-art layer maps with a legend
  (`.` = no tile). The parser validates shapes and derives palette counts, so levels are
  cheap to add: define a palette, draw the layers.
- `src/level/` — parser, scene (tiles, pop/reveal animations), controller (game rules).
- `src/props/` — procedural prop builders (tree, duck, house, …) shared by levels and the map.
- `src/map/` — the garden-city progression map.
- `src/engine/` — orthographic iso camera rig, raycast input, tiny tween system, number textures.
- `src/audio/` — synthesized pops, chimes, fanfare, and a generative ambient pad.
- `tests/e2e.spec.ts` — drives the real input path by projecting tile positions to screen
  coordinates via the `window.__game` test hook; completes every level end-to-end.
