# Changelog

All notable changes to Fluton Jump are documented here.
This project follows [Semantic Versioning](https://semver.org/).

## [1.0.0] — 2026-12-03

First release: Fluton takes flight.

### Added

- **Core climb** — fixed-timestep physics (120 Hz), one-way cloud platforms,
  side walls, ratcheting camera and altitude scoring.
- **Procedural sky** — an always-beatable level generator whose gap/width budget
  is capped against Fluton's real jump height, ramping gently to 2,600 m.
- **Platform types** — normal, drifters (moving), cracked (one bounce) and
  mirage (vanishes on contact), plus bouncy boing pads.
- **Fluton orbs** — arc-shaped clusters, orb wallet, +10 each, magnet pickups.
- **Soot mites** — stomp from above or shoot them; both award points and height.
- **Power-ups** — jetpack, magnet, shield and slow-fall with HUD countdown bars.
- **Fluton himself** — fully procedural canvas character with squash & stretch,
  blinking, a jetpack flame and six skins in the Dressing Room.
- **Progression** — XP for every point, a levelling curve, persistent best score,
  best altitude and run count.
- **Leaderboard** — local top-20 board with medals and per-run metadata.
- **Audio** — synthesised chiptune loop that thickens with altitude, plus
  Web-Audio SFX; music/sound toggles persist.
- **PWA** — web manifest, generated icons, service worker with offline play.
- **UI** — menu, pause sheet, run summary, dressing room, leaderboard and
  how-to-play screens; responsive from 320 px phones to desktop, with a
  portrait hint in landscape.
- **Quality** — 34 vitest specs (physics, collision, generator fairness,
  scoring, progression, palette), ESLint flat config, Prettier, GitHub Actions.
