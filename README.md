# FLUTON CLIMB

An endless one-tap wall climb, starring **Fluton** — the tuxedo cat from the
character sheet, artwork used exactly as drawn.

**Play:** https://fluton-jump.vercel.app

![Fluton](assets/fluton_front.png)

---

## How it plays

| Input | What happens |
| --- | --- |
| Tap / click anywhere, `Space`, `↑`, `W`, `A`, `D`, `←`, `→` | Leap to the opposite wall |
| Same input **in mid-air** | **Dash** — finishes the crossing instantly and slashes guards + blades out of the air (once per leap) |
| `P` / `Esc` | Pause (also auto-pauses when you switch tabs) |
| `M` | Mute |

Fluton climbs on his own, so the whole game is *when* you tap:

- **Spikes** line stretches of a wall and can never be slashed — be on the other wall when they pass. A red bloom along the stone warns you early.
- **Wooden balconies** and **paper lanterns** jut out of the tower; a dash does not clear them either.
- **Guards** patrol a stretch of wall, katana out. Running into one ends the run; a dash cuts them down.
- **Shuriken** are thrown from above, spinning down one of three lanes. A crimson arrow with a dashed rail marks the lane first.
- **Coins** sit in arcs across the corridor and hug the walls — some are only reachable if you leap at the right moment.
- **Scrolls** give a one-hit shield. **Kites** are a jetpack ride: 2.2 s of fast ascent that clears the shuriken below you.
- Kills freeze the tower for 55 ms, so a slash lands with weight. Every **100 m** chimes.
- Height in **metres** is the score. A dashed crimson line marks your personal best, so you can see the moment you pass it. The game-over card shows coins, best, guards slashed, rank and your best single run.

Difficulty ramps with altitude: the climb speeds up and the gaps tighten.
Easy / Normal / Hard change the starting speed, the ramp and the hazard density.

---

## One file, no build

`index.html` is the whole game — markup, styles and engine, no runtime
dependencies, no bundler. Open it and it runs.

Inside, the script is split into labelled sections:

```
1  CONFIG      tunables, levels, palette, storage keys
2  UTIL        clamp / lerp / random / storage
3  AUDIO       tiny WebAudio synth (leap, dash, coin, shield, kite, hit)
4  STORAGE     Leaderboard — async list() / submit(), swap for Firestore
5  INPUT       one tap, anywhere
6  FX          particles + score floaters
7  FLUTON      sprite strips cut from the character sheet (+ vector fallback)
8  WORLD       hazard generation, patrols, blades, collision
9  PLAYER      auto-climb, leap, dash, shield, kite
10 RENDERER    sky, tower, hazards, character, HUD paint
11 GAME        state machine, 120 Hz sub-stepped loop
12 UI          screens, HUD, leaderboard
13 BOOT
```

`window.FLUTON` exposes the internals for debugging (`FLUTON.Game.world`, …).

---

## The character

`assets/` holds sprite strips cut straight out of the supplied sheet — Fluton
in his black tailcoat, white dress shirt, white bow tie, white gloves and the
white glyph on his forehead. Nothing about him was redrawn or recoloured.

| File | Frames | Used for |
| --- | --- | --- |
| `fluton_climb.png` | 4 | clinging to a wall |
| `fluton_jump.png` | 2 | mid-leap and dash |
| `fluton_fall.png` | 2 | back view (falling / boost) |
| `fluton_front.png` | 2 | front view (kite, menu) |

Strips are one row, equal-width frames, transparent PNG (see
`assets/README.md`). If a file is missing the engine falls back to a vector
Fluton so the corridor is never empty.

The world is deliberately paper-light: the cat is ink-black, so he needs a pale
sky to read against. Hazards carry the only saturated colour — crimson spikes
and blades, amber lanterns, gold coins.

---

## Leaderboard

`LocalLeaderboard` stores the top 10 in `localStorage` behind
`async list() / submit()`. To go global, replace the class with a Firestore (or
any REST) implementation — nothing else in the game changes:

```js
class FirestoreLeaderboard {
  constructor(db) { this.db = db; }
  async list() {
    const snap = await this.db.collection('scores').orderBy('height', 'desc').limit(10).get();
    return snap.docs.map((d) => d.data());
  }
  async submit(entry) {
    await this.db.collection('scores').add({ ...entry, date: Date.now() });
    return { rank: null, entry };
  }
}
```

---

## Dev notes

- Deployed as a static site on Vercel; `vercel.json` sets `cleanUrls`, long-lived
  caching for `/assets/*` and revalidation for `index.html`.
- `legacy/v1/` keeps the previous Vite build of the older game. It is not deployed
  and not linked from anywhere.
- Source of the strips lives in `build/make_sprites.py` (crop → transparent →
  strip). Regenerate with `python3 build/make_sprites.py`.

Created by [@lebsageai](https://github.com/lebsageai).
