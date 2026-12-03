# FLUTON CLIMB

An endless one-tap wall climb, starring **Fluton** — the tuxedo cat from the
character sheet, artwork used exactly as drawn (nothing redrawn, nothing recoloured).

**Play:** https://fluton-jump.vercel.app

![Fluton](assets/fluton_front.png)

---

## How it plays

| Input | What happens |
| --- | --- |
| Tap / click anywhere, `Space`, `↑`, `W`, `A`, `D`, `←`, `→` | Leap to the opposite wall |
| Same input **in mid-air** | **Dash** — finishes the crossing instantly and slashes guards + shuriken (once per leap) |
| `P` / `Esc` | Pause (also auto-pauses when you switch tabs) |
| `M` | Mute |

Fluton climbs on his own, so the game is *when* you tap:

- **Spikes** line stretches of a wall and can never be slashed — be on the other wall when they pass. A crimson bloom along the stone warns you early.
- **Balconies** and **paper lanterns** jut out of the tower; a dash does not clear them either.
- **Guards** patrol a stretch of wall, katana out. Running into one ends the run; a dash cuts them down.
- **Shuriken** spin down the corridor. A crimson arrow with a dashed rail marks the lane before the throw.
- **Coins** arc across the corridor and hug the walls — some only reachable if you leap at the right moment.
- **Scrolls** give a one-hit shield (the chip under the pause button shows it). **Rockets** are a ride: 2.2 s of fast ascent that wipes the shuriken below you.
- Every slash freezes the tower for 50 ms so the hit lands with weight.
- Height in **metres** is the score. A dashed crimson line marks your personal best, so you see the moment you pass it. The run card shows coins, best, guards slashed, rank and your best single run.

Difficulty ramps with altitude: the climb speeds up and the gaps tighten.
Easy / Normal / Hard change the climb rate, the ramp and the hazard density.

---

## The look

Night city. The cat is ink-black, so the world stays dark — but the corridor is
painted in saturated warm light (a lit wall edge, amber windows, gold coins, a
soft moon) so he always reads against it. The only loud colour is danger
crimson, and every hazard body is pale against the shadowed skyline.

The HUD is deliberately tiny and never collides: height top-left, coins
top-right, mute + pause stacked underneath, power-up chips below those, hints
along the bottom. It was checked at 340×600, 390×664, 430×860, 860×420 and
1280×860.

---

## One file, no build

`index.html` is the whole game — markup, styles, engine and art (base64-inlined)
in a single file, no runtime dependencies, no bundler. Open it and it runs.

Inside, the script is split into labelled sections:

```
1  CONFIG      tunables, levels, palette, storage keys
2  UTIL        clamp / lerp / random / storage
3  AUDIO       tiny WebAudio synth (leap, dash, coin, shield, boost, hit, best)
4  STORAGE     top-10 leaderboard — async list() / submit(), swap for Firestore
5  INPUT       one tap, anywhere
6  FX          particles + score floaters
7  FLUTON      sprite strips baked from the character sheet
8  WORLD       hazard generation, patrols, shuriken, collision
9  PLAYER      auto-climb, leap, dash, shield, boost
10 RENDERER    sky, walls, hazards, character, HUD paint
11 GAME        state machine, 120 Hz sub-stepped loop
12 UI          screens, HUD, leaderboard
13 BOOT
```

`window.FLUTON` exposes the internals for debugging (`FLUTON.Game.world`, …).

---

## The character

`assets/` holds the sprite strips cut straight out of the supplied sheet —
Fluton in his black tailcoat, white dress shirt, white bow tie, white gloves
and the white glyph on his forehead. No frame was redrawn, retinted or filtered.

| File | Frames | Used for |
| --- | --- | --- |
| `fluton_climb.png` | 4 | clinging to a wall |
| `fluton_jump.png` | 2 | mid-leap and dash |
| `fluton_fall.png` | 2 | back view (falling / boost) |
| `fluton_front.png` | 2 | front view (boost, menu) |
| `fluton_head.png` | 1 | menu badge (cropped from the logo lockup) |

---

## Leaderboard

Scores live in the browser: the top 10 runs are kept in `localStorage` behind
`async list() / submit()`. To make it global, replace that object with a
Firestore (or any REST) implementation — nothing else in the game changes.

---

## Dev notes

- Static site on Vercel; `vercel.json` sets `cleanUrls`, long-lived caching for
  `/assets/*` and revalidation for `index.html`.
- `legacy/v1/` keeps the previous Vite build of the older game. It is not
  deployed and not linked from anywhere.
- The single-file build is produced from `climb/src/{shell.html,game.js}` +
  `climb/build.py` (inlines art as `window.__FLUTON_ART__`).

Created by [@lebsageai](https://github.com/lebsageai).
