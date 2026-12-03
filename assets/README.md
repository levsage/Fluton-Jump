# Fluton sprite strips

Every image here was cut straight out of the supplied character sheet — the
same cat, same tailcoat, same colours. Nothing was redrawn.

## Files the game loads

| File | Frames | Frame size | Used for |
| --- | --- | --- | --- |
| `fluton_climb.png` | 4 | 596 × 756 | clinging to a wall |
| `fluton_jump.png` | 2 | 596 × 756 | mid-leap and dash |
| `fluton_fall.png` | 2 | 519 × 756 | back view (falling, kite) |
| `fluton_front.png` | 2 | 512 × 756 | front view (kite, menu) |

Rules:

- one horizontal row, equal-width frames, left to right
- transparent PNG (`RGBA`), no background plate
- feet sit about 1.5 % above the bottom edge of the frame — the engine plants
  that edge on the wall
- the game draws each frame **158 logical px** tall, so anything near that
  resolution stays crisp on a 2× screen

## Replacing them

Drop in new strips with the same names and frame counts and nothing else has to
change. Different frame counts work too — edit `Sprites.defs` in the engine
(`frames`, `fps`). If a file is missing entirely the engine falls back to a
vector Fluton, so the game never shows an empty corridor.

## Optional wordmark

`fluton_logo.png` — transparent PNG, max ~320 × 132 px. If it is absent the menu
falls back to the type-set FLUTON / CLIMB lockup.
