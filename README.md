# FLUTON WHACK

Nine holes, one mallet. **Fluton** — the cat in the pumpkin — pops out of a
fairground lawn, so you bonk him before he ducks. Chain hits for a combo, and
mind the bombs.

**Play:** https://fluton-jump.vercel.app

![Fluton Whack](docs/preview.png)

![Menu](docs/menu.png)

---

## The Fluton band

The top of the screen is the Fluton banner: black curtain, chrome bevel and the
two Fluton discs (`Art.disc` on the canvas, matching the geometry of the artwork),
with the live copy `TAP THE CAT · AVOID THE BOMB · 60 SECONDS` above them. The
band is `--band-h: clamp(104px, 21vh, 190px)` tall; the lawn, the field and every
screen start underneath it, so the discs are never covered and nothing is
re-laid-out. The banner's own headline copy is not used — game info is what the
band carries, and it fades away once a round starts.

## Theme

Black stage with brushed-chrome discs, buttons and light: the page background is near-black
(`#08080a`), primary actions are polished chrome slabs, secondary buttons are dark glass with a
chrome hairline, and the backdrop carries rainbow prism streaks with a chrome moon. Only colours
changed — every button, label, and dimension is unchanged.

## How it plays

| Input | What happens |
| --- | --- |
| Tap / click a cat | Bonk it |
| `1`–`9` (desktop) | Whack that hole, in reading order |
| `Space` | Bonk the most urgent cat on the lawn |
| `P` / `Esc` | Pause (also auto-pauses when you switch tabs) |
| `M` | Mute |

- **A cat** is 10 points. The **golden cat** — same artwork, with a crown and
  gold fur — pays 50 but ducks quickly.
- **Bombs** cost 20 points and break your chain — look before you tap.
- **Combos:** every third hit in a chain raises the multiplier (x1.5, x2, x2.5,
  up to x3). Let one cat escape, or bonk an empty hole, and the chain resets.
- The round speeds up as it goes: cats stay up for less time and pop more often.

One rule set, one minute: **60 seconds of Classic**, and the round gets faster as
it goes. (The old Classic/Rush/Zen picker is gone from the menu.)

The end card reports score, hits, accuracy, best combo, golden cats, rank and
your mode best. Bests are kept per mode, and there's a local top-10.

---

## Fluton

The character is **your artwork**: the cat with the checkered bow tie, used
exactly as drawn. Your PNG already carried a clean alpha channel, so there is no
keying, no redraw and no repaint — just a downscale to game size (480 px wide,
31 KB WebP) inlined into the page.

He is a head-and-paws bust, so the layout is fitted to that: he rises out of the
mouth of the hole with his paws on the rim, and each cell is sized from the
sprite so he fills his column without touching the row above.

Two kinds of cat, plus the bomb:
- **normal cat** — the artwork as drawn, 10 points.
- **golden cat** — an amber tint baked offscreen (so nothing washes onto the
  lawn), a small crown between the ears and a sparkle. Worth 50, but shy: it
  ducks sooner.
- **bomb** — a dark shell with a lit fuse, drawn 1.5x the old size so it reads
  instantly, and its tap area follows the bigger shell. -20 and it breaks your
  chain.

The golden variant only adds to the sprite (tint + crown + sparkle); the drawing
itself is never replaced. The forehead mark is your logo: the stencil is
extracted from the uploaded logo once, and the menu badge and favicon use your
actual logo bitmap.

## Sound

Everything is synthesised in the page with WebAudio — no audio files.

- **Background music:** an eight-bar fairground carousel loop at 96 bpm, written
  as note tables (music-box triangle lead, oom-pah sine bass, off-beat tick).
  It starts with the round, ducks out on pause, comes back on resume, stops at
  the final whistle and stops when you mute. Notes are scheduled a beat or two
  ahead off the audio clock, so it stays in time even when frames drop.
- **Effects:** bonk (pitch climbs with the combo), a golden arpeggio, bomb noise,
  tick, start, over and new-best jingles.

Sound is one state everywhere: a round speaker button in the top-right corner of
the menu, the speaker in the HUD and the pause card all toggle the same mute,
and every icon shows a slash when sound is off. The scores screen is called
**LEADERBOARD**.

## The look

A daylight fairground: bunting, drifting clouds, a low sun, layered green hills
and a mown lawn that runs off the bottom of the screen. Holes are soil rims with
a dark throat — the cat rises out of the mouth and is cut off by the near rim, so
he reads as coming out of the ground rather than floating. Everything is drawn
from vectors plus two inlined images (your character, your logo); the whole game
is one self-contained `index.html` (~128 KB) with no network calls.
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
