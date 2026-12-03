# GRAVITY SWITCH

A one-button gravity runner. Your runner sprints right on his own; one tap
inverts gravity, drops you to the ceiling, and you keep running upside down.

**Play:** https://fluton-jump.vercel.app

![Gravity Switch](docs/preview.png)

---

## How it plays

| Input | What happens |
| --- | --- |
| Tap / click anywhere, `Space`, `↑`, `↓`, `←`, `→`, `W`, `Z`, `Enter` | Invert gravity — floor ⇄ ceiling |
| `P` / `Esc` | Pause (also auto-pauses when you switch tabs) |
| `M` | Mute |

Your runner is always moving right, so the game is entirely about *when* you
flip:

- **Holes** open in one plane at a time. Flip before the hole, or you fall out of the world.
- **Spikes** line a stretch of one plane. A flip takes you clear; staying put ends the run.
- **Coins** arc across the corridor and along the safe lane.
- **Turbo strips** on the floor give a short speed burst.
- **Checkpoint flags** every 200 m bank your progress on the HUD.
- The further you run the faster he moves, so the flip window keeps tightening.

Easy / Normal / Hard change the running speed, the hole widths and the spike density.

---

## The look

Daylight over a flooded city: a pale teal sky, a low sun, and layered skyline
parallax in washed-out greens. The two planes are steel decking with a running
cyan chevron light, so the safe surfaces glow and everything dangerous is
crimson. Paper lanterns and distant airships drift through the shaft so a tall
phone screen never reads empty.

The whole game — markup, styles, engine — is one self-contained `index.html`
(~80 KB) with no dependencies and no build step. `window.GRAVITY` exposes the
internals (`GRAVITY.Game.world`, `GRAVITY.Render`, …).

---

## Fair generation

The track is generated one *cycle* at a time: one hazard (a hole or a spike run
on one plane), then a long both-planes-solid stretch to land in. A cycle never
contains two hazards, so there is always a valid tap somewhere. The
`gsolve` QA script walks 150 km of generated track per difficulty with a
backward-reachability solver and asserts that every grounded position can still
survive — currently 0 unwinnable states and 0 places where both planes are open.

---

## Leaderboard

The top 10 runs live in `localStorage` behind a small `Board` object; swap it for
Firestore or any REST endpoint and nothing else changes.

---

## Dev notes

- `gravity/src/{game.js,shell.html}` + `gravity/build.py` assemble `index.html`.
- `legacy/` keeps the earlier builds:
  - `legacy/fluton-climb/` — the previous game (Fluton Climb), single file.
  - `legacy/v1/` — the old Vite build that came before it.
  Neither is linked or deployed.
- Deployed as a static site on Vercel (`vercel.json`: clean urls, long cache for
  assets, revalidate `index.html`).

Created by [@lebsageai](https://github.com/lebsageai).
