# Contributing to Fluton Jump

Thanks for wanting to help Fluton climb. A few ground rules keep the game fast
and hackable.

## Setup

```bash
npm install
npm run dev
```

## Before you open a PR

```bash
npm run check   # lint + format:check + test + build
```

Run `npm run format` first if Prettier complains. Keep the build green — there
are no runtime dependencies and we'd like to keep it that way.

## Where things live

| Area                                   | File(s)                                   |
| -------------------------------------- | ----------------------------------------- |
| Feel & tuning (gravity, jumps, speeds) | `src/config/constants.js`                 |
| Difficulty ramp                        | `src/systems/Difficulty.js`               |
| Level layout rules                     | `src/systems/LevelGenerator.js`           |
| Physics, scoring, entity updates       | `src/core/World.js`                       |
| Anything drawn on the canvas           | `src/rendering/sprites.js`, `Renderer.js` |
| Screens & copy                         | `src/ui/UIManager.js`, `src/ui/HUD.js`    |
| Colours, layout, motion                | `src/styles/main.css`                     |

## Conventions

- **Plain ES modules**, no framework, no runtime dependencies.
- The simulation must stay **deterministic**: put randomness in the generator
  behind its injected `rng`, never inside physics.
- New gameplay rule → new test in `tests/`. The suite runs headless, without a
  canvas, so keep new logic out of draw code.
- Respect `prefers-reduced-motion` for anything that loops.
- Keep the bundle small: it ships at ~22 kB gzipped today.

## Reporting bugs

Include your device/browser, what you expected, and — if you can — the
`window.__fluton` state from the console plus a screenshot.
