# FLUTON JUMP — drop your art here

The game runs with **zero image files** (it draws Fluton itself). The moment you
put these PNGs in this folder, the game uses them instead — no code changes.

```
fluton-jump.html        the whole game (single file)
assets/
├── fluton_logo.png     menu logo  (transparent PNG, wide, ~600–1200 px)
├── fluton_idle.png     6 frames, horizontal strip
├── fluton_run.png      8 frames, horizontal strip
├── fluton_jump.png     4 frames, horizontal strip
├── fluton_fall.png     4 frames, horizontal strip
└── fluton_hit.png      5 frames, horizontal strip
```

## Strip rules

- **One row per sheet.** All frames identical size, laid out left → right.
  The game slices the strip into N equal columns.
- **Transparent background** (PNG-32). Trim empty space but keep every frame
  the same canvas size, or the character will jitter.
- Character should face **right**; the game flips it automatically for the left
  wall. Feet near the bottom edge of each frame.
- Tallest sheet wins visually: a frame around **256 × 320 px** looks crisp on
  phones and desktops (the game scales to ~78 logical px tall).
- Frame counts are set in `SPRITE.sheets` inside the HTML if you want more.

## What each state is used for

| Sheet | Plays when |
| --- | --- |
| `fluton_idle` | menu showcase, and any moment the cat is standing still |
| `fluton_run` | hugging a wall (climbing or sliding) |
| `fluton_jump` | airborne and moving up — crossing to the other wall |
| `fluton_fall` | airborne and moving down |
| `fluton_hit` | the game-over death animation |

## Logo

`fluton_logo.png` replaces the text wordmark in the menu. If it is missing the
menu falls back to the styled "FLUTON JUMP" text, so the page never looks broken.

## Making sheets from a single mascot image

Any sprite tool works (Aseprite, Photoshop, TexturePacker). Free path:
<https://www.piskelapp.com> → import your mascot → duplicate/pose frames →
*Export → Horizontal sprite sheet*. Keep the transparent background.
