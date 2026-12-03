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

The character is **your artwork**: the cat with the checkered bow tie, used
exactly as drawn. Your PNG already carried a clean alpha channel, so there is no
keying, no redraw and no repaint — just a downscale to game size (480 px wide,
31 KB WebP) and an inline into the page. The same bitmap is the menu mascot in
the bottom corner, so there is one drawing of the character and it is yours.

Layout was fitted around a head-and-paws cut-out rather than a standing body: he
rises out of the mouth of the hole with his paws on the rim, and each cell is
sized from the sprite so he fills his column without touching the row above.

The variants build on the sprite and never replace it:
- **normal** — the artwork as drawn.
- **golden cat** — an amber tint baked offscreen (so nothing washes onto the
  lawn), a small crown between the ears, and a sparkle.
- **hard hat** — a hi-vis hat drawn on the crown of the head, sized from the
  artwork so it clears both ears and sits just above the forehead emblem; the
  second hit cracks it and dims the shine.
- **bonk** — squash plus a flash on the sprite itself.

The forehead mark is your logo: the stencil is extracted from the uploaded logo
once, and the menu badge and favicon use the actual logo bitmap.

## The look

A daylight fairground: bunting, drifting clouds, a low sun, layered green hills
and a mown lawn that runs off the bottom of the screen. Holes are soil rims with
a dark throat — the cat rises out of the mouth and is cut off by the near rim, so
he reads as coming out of the ground rather than floating. Everything is drawn
from vectors plus two inlined images (your character, your logo); the whole game
is one self-contained `index.html` (~132 KB) with no network calls.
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
