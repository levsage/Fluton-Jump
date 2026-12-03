# FLUTON WHACK

Nine holes, one mallet. **Fluton** — the cat in the pumpkin — pops out of a
fairground lawn, so you bonk him before he ducks. Chain hits for a combo, and
mind the bombs.

**Play:** https://fluton-jump.vercel.app

![Fluton Whack](docs/preview.png)

![Menu](docs/menu.png)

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

The character is **your artwork**: the cat in the pumpkin, cut out of the
original illustration (background removed, edge softened) and inlined in the
page as a single WebP, so it is the same drawing everywhere — in the holes, in
the menu corner, and nothing is redrawn by hand.

Retouch, kept deliberately light so the art stays yours: a warm rim light on the
upper-left silhouette to match the fairground sun, a small contrast/warmth lift
so he pops against the green lawn, and a soft ground shadow. No colour change to
the cat or the pumpkin.

The variants keep the same sprite and only add to it:
- **normal** — the artwork as drawn.
- **golden cat** — a baked amber tint (done offscreen, so nothing washes onto the
  lawn), a small crown above the ears and a sparkle.
- **hard hat** — a hi-vis hard hat drawn over the ear tips, with the forehead
  emblem carried up onto the hat so the logo is never covered; the second hit
  cracks it and dims the shine.
- **bonk** — squash plus a quick flash on the sprite itself.

The mark on the forehead is yours too: the stencil is extracted from the uploaded
logo once, and the menu badge, favicon and crown-free UI badge all use your actual
logo bitmap.

## The look

A daylight fairground: bunting, drifting clouds, a low sun, layered green hills
and a mown lawn that runs off the bottom of the screen. Holes are soil rims with
a dark throat — the cat rises out of the mouth and is cut off by the near rim, so
he reads as coming out of the ground rather than floating. Everything is drawn
from vectors plus two inlined images (your character, your logo); the whole game
is one self-contained `index.html` (~125 KB) with no network calls.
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
