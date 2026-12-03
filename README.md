# WHACK-A-MOLE

Nine holes, one mallet. Moles pop out of a fairground lawn — tap them before
they duck, chain hits for a combo, and mind the bombs.

**Play:** https://fluton-jump.vercel.app

![Whack-a-Mole](docs/preview.png)

---

## How it plays

| Input | What happens |
| --- | --- |
| Tap / click a mole | Whack it |
| `1`–`9` (desktop) | Whack that hole, in reading order |
| `Space` | Whack the most urgent mole on the lawn |
| `P` / `Esc` | Pause (also auto-pauses when you switch tabs) |
| `M` | Mute |

- **Normal moles** are 10 points. **Blue helmets** take two hits and pay 25.
  **Golden moles** pay 50 but duck quickly.
- **Bombs** cost 20 points and break your chain — look before you tap.
- **Combos:** every third hit in a chain raises the multiplier (x1.5, x2, x2.5,
  up to x3). Let one mole escape, or whack an empty hole, and the chain resets.
- The round speeds up as it goes: moles stay up for less time and pop more often.

Three modes: **Classic** (60 s), **Rush** (30 s, faster moles), **Zen**
(no timer — practise the lawn).

The end card reports score, hits, accuracy, best combo, golden moles, rank and
your mode best. Bests are kept per mode, and there's a local top-10.

---

## The look

A daylight fairground: bunting, drifting clouds, a low sun, layered green hills
and a mown lawn that runs off the bottom of the screen. Holes are soil rims with
a dark throat — moles rise out of the mouth and are cut off by the near rim, so
they read as coming out of the ground rather than floating. Everything is drawn
from vectors; the whole game is one self-contained `index.html` (~77 KB) with no
dependencies, no images and no build step. `window.WHACK` exposes the internals.

Layout is measured from the viewport each resize: three columns of holes fill
the width and the rows fill the height, capped so a mole never bleeds into the
hole above it. Checked at 340×600, 390×664, 860×420, 820×1180 and 1280×800.

---

## Dev notes

- `whack/src/{game.js,shell.html}` + `whack/build.py` assemble `index.html`.
- `legacy/` keeps the earlier games; none are linked or deployed:
  - `legacy/gravity-switch/` — the previous one-button gravity runner.
  - `legacy/fluton-climb/` — the climb game before that.
  - `legacy/v1/` — the original Vite build.
- Static site on Vercel.

Created by [@lebsageai](https://github.com/lebsageai).
