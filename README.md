<div align="center">

# FLUTON JUMP

**An endless 2D vertical climber.** Leap between neon walls as Fluton the
tuxedo cat, dodge glitch traps, hoard coins and climb for height.

![single file](https://img.shields.io/badge/build-none%20needed-6ef2c4)
![deps](https://img.shields.io/badge/runtime%20deps-0-9d8bff)
![size](https://img.shields.io/badge/index.html-96%20kB-ff7ba8)
![license](https://img.shields.io/badge/license-MIT-ffd166)

**▶ Play: [fluton-jump.vercel.app](https://fluton-jump.vercel.app)**

</div>

---

## Play it

```bash
git clone https://github.com/levsage/Fluton-Jump.git
cd Fluton-Jump
# just open the file…
open index.html        # macOS  (or: xdg-open / double-click)

# …or serve the folder (needed only if you add your own sprite sheets)
python3 -m http.server 8000   # -> http://localhost:8000
```

No install, no build step, no dependencies. One HTML file with the whole game
in it, a canvas, and a WebAudio synth for sound.

## How to play

| Action | Keyboard | Touch |
| --- | --- | --- |
| Climb the wall you are on | Hold `→` on the right wall / `←` on the left | Hold that side of the screen |
| Leap across the corridor | Tap the opposite direction | Tap the opposite half |
| Pause | `P` / `Esc` | ❚❚ button |
| Mute | `M` | 🔊 button |

Release and the cat slides down — keep holding to keep climbing.

- **Height (metres)** is your score; **coins** are counted on the board.
- **Traps:** wall spikes, spinning saws, floating glitch shards, falling glitch
  blocks. They start after a short grace period and thicken with altitude.
- **The void** rises from below and ends the run.
- **Levels:** Easy / Normal / Hard change the starting speed, the difficulty
  ramp and the hazard density.

## Your art: drop these in `assets/`

The game ships with a built-in vector Fluton, so it is complete as-is. Add these
PNGs and it uses them instead — no code changes:

```
assets/
├── fluton_logo.png     menu logo (transparent, wide)
├── fluton_idle.png     6 frames, horizontal strip
├── fluton_run.png      8 frames, horizontal strip
├── fluton_jump.png     4 frames, horizontal strip
├── fluton_fall.png     4 frames, horizontal strip
└── fluton_hit.png      5 frames, horizontal strip
```

Same-size frames, one row, transparent background, character facing right.
Full details, strip rules and a free tool: [`assets/README.md`](assets/README.md).

## Code map

Everything lives in `index.html`, in clearly labelled sections:

```
CONFIG              every tunable number (gravity, speeds, spacing, ramp)
UTIL                clamp/lerp/rand + a safe localStorage wrapper
ASSETS              sprite-sheet + logo loader with graceful fallbacks
AUDIO               WebAudio jump / coin / hit synth, mute toggle
STORAGE/LEADERBOARD async list()/submit() — swap in Firebase or Mongo here
INPUT               keyboard, pointer halves, touch zones, hold-to-climb
PARTICLES           coin bursts, dust, score floaters
PLAYER              wall-attach physics, climb/slide, animation states
WORLD               spawner, hazards, coins, camera, rising void
RENDERER            walls, parallax, traps, character, FX
GAME                state machine + fixed-timestep loop
UI                  menus, HUD, leaderboard, game over
BOOT                asset load then start
```

**Swapping the leaderboard backend** — `LocalLeaderboard` is the only class the
game talks to, and it is already async:

```js
class FirestoreLeaderboard {
  async list() { /* top 10 by height */ }
  async submit(entry) { /* add + return rank */ }
}
```

Point `Leaderboard` at it and nothing else changes (a sketch is in the file).

## Deploying

Static site — `vercel.json` only adds caching headers. Any host works:

```bash
vercel --prod          # or connect the repo; output is ./ (no build command)
```

## Notes

- `legacy/v1/` holds an earlier, unrelated Vite/Canvas climber (kept for
  reference, not deployed). The site root is this single-file game.
- Created by **@lebsageai**. MIT licensed.
