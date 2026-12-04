# 4walls

A small life sim about a couple sharing a home, in strict TypeScript and
Canvas 2D, with no UI framework and no runtime dependencies. Everything,
characters included, is drawn in code.

The **Club** tab is the start of Club Night: a virtual amapiano dance floor for
rehearsing DJ sets against a simulated crowd. See
[`docs/club-night/spec.md`](docs/club-night/spec.md).

## Run

Needs Node 22 and pnpm 9.

```sh
pnpm install
pnpm dev          # http://localhost:5173
pnpm build        # typecheck + production build
```

## Test

```sh
pnpm test         # Vitest: sim and camera unit tests (Node, no browser)
pnpm test:e2e     # Playwright: every tab, old saves, the Club tab
```

Offline (no Playwright browser download), point it at an installed Chrome:

```sh
CHROME_PATH="/path/to/chrome" pnpm test:e2e
```

## Layout

| Path | What |
| --- | --- |
| `src/main.ts` | Tabs; rebuilds the app on every `GameState` update |
| `src/state.ts` | `GameState`, `update()`, save/load and migrations |
| `src/sim.ts` | Home clock, needs decay, unlocks |
| `src/views/` | One file per home tab |
| `src/world/` | Iso projection, pathfinding, sprites, shared canvas helpers |
| `src/club/sim/` | Club sim: pure TypeScript, no DOM, seeded RNG only |
| `src/club/` | Club tab: camera, rendering, view |
| `e2e/` | Playwright tests |
| `docs/` | Specs and plans |

## Rules for the club sim

- No DOM, timers, clocks or `Math.random` under `src/club/sim/`;
  `purity.test.ts` enforces it.
- Same seed, same set, same inputs → same event log.
- Club state stays out of `GameState` and the home save.

## License

[MIT](LICENSE).
