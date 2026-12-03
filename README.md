# FLUTON WHACK

Nine holes, one mallet. **Fluton** — the black cat in the suit — pops out of a
fairground lawn, so you bonk him before he ducks. Chain hits for a combo, and
mind the bombs.

**Play:** https://fluton-jump.vercel.app

![Fluton Whack](docs/preview.png)

---

## How it plays

| Input | What happens |
| --- | --- |
| Tap / click a cat | Bonk it |
| `1`–`9` (desktop) | Whack that hole, in reading order |
| `Space` | Bonk the most urgent cat on the lawn |
| `P` / `Esc` | Pause (also auto-pauses when you switch tabs) |
| `M` | Mute |

- **Fluton** is 10 points. **A hard hat** takes two hits and pays 25.
  The **golden cat** (same suit, crown and gold fur) pays 50 but ducks quickly.
- **Bombs** cost 20 points and break your chain — look before you tap.
- **Combos:** every third hit in a chain raises the multiplier (x1.5, x2, x2.5,
  up to x3). Let one cat escape, or bonk an empty hole, and the chain resets.
- The round speeds up as it goes: cats stay up for less time and pop more often.

Three modes: **Classic** (60 s), **Rush** (30 s, faster cats), **Zen**
(no timer — practise the lawn).

The end card reports score, hits, accuracy, best combo, golden cats, rank and
your mode best. Bests are kept per mode, and there's a local top-10.

---

## Fluton

The character is the mascot from the reference sheet: a black cat in a black
suit, white shirt and checkered bow tie, big amber eyes with a ringed pupil, a
notched ear, whiskers, and the **Fluton emblem on his forehead**.

That emblem is your logo, and it is not redrawn by hand: the white mark is
extracted from the uploaded artwork once and cached as a stencil, then stamped on
his forehead at whatever size is needed. On the hard-hat cat it moves up onto the
hat so the mark is never hidden, and on the crowned golden cat it sits just under
the crown. The menu badge, the favicon and the peeking mascot all use your actual
logo bitmap, so the head logo is the same mark everywhere.

The menu keeps him on screen: he peeks up out of the lawn in the bottom corner,
bobbing.

## The look

A daylight fairground: bunting, drifting clouds, a low sun, layered green hills
and a mown lawn that runs off the bottom of the screen. Holes are soil rims with
a dark throat — the cat rises out of the mouth and is cut off by the near rim, so
he reads as coming out of the ground rather than floating. Everything is drawn
from vectors apart from three small inlined PNGs (logo, badge, menu cat); the
whole game is one self-contained `index.html` (~105 KB) with no network calls.
`window.WHACK` exposes the internals.

Layout is measured from the viewport each resize: three columns of holes fill
the width and the rows fill the height, capped so a cat never bleeds into the
hole above it. The menu goes side-by-side in short landscape windows. Checked at
340×600, 360×740, 390×664, 430×932, 860×420, 820×1180 and 1280×800.

---

## Dev notes

- `whack/src/{game.js,shell.html}` + `whack/build.py` assemble `index.html`.
- `legacy/` keeps the earlier games; none are linked or deployed:
  - `legacy/gravity-switch/` — the one-button gravity runner before this.
  - `legacy/whack-a-mole/` — the mole version, before Fluton moved in.
  - `legacy/fluton-climb/` — the climb game before that.
  - `legacy/v1/` — the original Vite build.
- Static site on Vercel.

Created by [@lebsageai](https://github.com/lebsageai).
