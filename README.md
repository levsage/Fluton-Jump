<div align="center">

<img src="public/icons/icon-192.png" width="104" alt="Fluton" />

# Fluton Jump

**A floaty vertical climber starring Fluton, a glowing sky-puff.**
Bounce up an endless ladder of cloud platforms, hoard fluton orbs, stomp soot mites
and chase your best altitude. No login, no install, works offline.

![version](https://img.shields.io/badge/version-1.0.0-59c8ff)
![license](https://img.shields.io/badge/license-MIT-6ef2c4)
![zero deps](https://img.shields.io/badge/runtime%20deps-0-9d8bff)

<img src="docs/images/screenshot-menu.jpg" width="230" alt="Main menu" />
&nbsp;
<img src="docs/images/screenshot-play.jpg" width="230" alt="Gameplay" />
&nbsp;
<img src="docs/images/screenshot-over.jpg" width="230" alt="Run summary" />

</div>

---

## ✨ What it is

Fluton Jump is a Doodle-Jump–style one-more-run game built with plain
HTML + Canvas + ES modules. Everything you see and hear is generated at runtime:
no sprite sheets, no audio files, no runtime dependencies.

|                                       |                                                                                                     |
| ------------------------------------- | --------------------------------------------------------------------------------------------------- |
| ☁️ **Endless, always-beatable climb** | The level generator caps every gap against Fluton's real jump height, so a fair route always exists |
| 🪙 **Fluton orbs**                    | Score + currency, with orb arcs, magnetism and a persistent wallet                                  |
| 👾 **Soot mites**                     | Patrol platforms — stomp them from above or shoot them with energy bolts                            |
| 🎒 **Power-ups**                      | Jetpack, magnet, shield and slow-fall, each with a live HUD timer                                   |
| 🎨 **Dressing room**                  | Six looks from _Classic Puff_ to _Soot Shadow_, bought with orbs you actually earned                |
| 🏆 **Leaderboard**                    | Your top 20 runs, stored locally so it works offline                                                |
| 📈 **Player level**                   | Every point is XP; the level curve and XP bar carry across runs                                     |
| 🎹 **Synthesised audio**              | Chiptune sky loop that thickens as you climb, plus Web-Audio SFX                                    |
| 📱 **Touch + keyboard + PWA**         | Hold the on-screen pads, use arrows/A-D, install and play offline                                   |
| 🧪 **Tested**                         | 34 unit tests over physics, generator fairness, scoring and progression                             |

## 🕹️ Controls

| Action | Keyboard            | Touch                                      |
| ------ | ------------------- | ------------------------------------------ |
| Move   | `←` `→` or `A` `D`  | Hold the ◀ ▶ pads (or either lower corner) |
| Shoot  | `Space`, `↑` or `W` | ⚡ pad                                     |
| Pause  | `P` or `Esc`        | ❚❚ button                                  |

## 🚀 Getting started

Requires **Node.js ≥ 20**.

```bash
git clone https://github.com/levsage/Fluton-Jump.git
cd Fluton-Jump
npm install
npm run dev      # http://localhost:5173
```

Production build:

```bash
npm run build    # -> dist/
npm run preview  # serve the build locally
```

## ✅ Quality gates

```bash
npm run test         # vitest, 34 specs
npm run lint         # eslint (flat config)
npm run format:check # prettier
npm run check        # lint + format + test + build (what CI runs)
npm run icons        # regenerate the PWA icons (pure Node, no deps)
```

## 🧱 Project structure

```
src/
├─ config/        tuning constants, skins
├─ core/          Game (state machine), World (simulation), GameLoop, Input, EventBus
├─ entities/      Player, Platform, Orb, Mite, Powerup, Projectile, Particle
├─ rendering/     Renderer (canvas), sprites (all procedural drawing), palette
├─ services/      storage, profile/XP, wallet, skins, settings, leaderboard, SW
├─ systems/       Camera, Collision, Difficulty, LevelGenerator, AudioManager
├─ ui/            UIManager (screens), HUD, tiny DOM helpers
└─ styles/        main.css
tests/            vitest specs (systems, level, world)
tools/            icon renderer
public/           manifest, service worker, icons
```

**Design notes**

- The simulation runs on a **fixed 120 Hz timestep** (`GameLoop`) so physics is
  deterministic and frame-rate independent; rendering interpolates separately.
- The **level generator** is seeded-injectable (`new LevelGenerator(rng)`), which
  is what lets the tests assert fairness properties rather than snapshots.
- The canvas draws in a **fixed logical width (420 px)** and adapts its visible
  height to the viewport, so phones, tablets and desktops all get a full-bleed
  sky. The HUD aligns to that play column via `--play-left` / `--play-width`.
- Audio never instantiates an `AudioContext` before a user gesture, so browsers
  don't warn or silently mute the game.

## 🚢 Deploying

The repo ships with [`vercel.json`](vercel.json) (framework preset `vite`,
output `dist`). Import the repository on Vercel and it deploys on every push to
`main` — or run `vercel --prod`.

Any static host works too: `npm run build` and serve `dist/`.

## 🗺️ Roadmap

- [ ] Daily seed runs with a shared board
- [ ] Cloud leaderboard (opt-in) alongside the local one
- [ ] More platform types: wind gusts, thunderheads
- [ ] Boss band every 1,000 m

## 📄 License

MIT © levsage — see [LICENSE](LICENSE).
