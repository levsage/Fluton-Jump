# Live leaderboard

Fluton Whack keeps a single **global top 10** that every visitor shares.

## How it behaves
- The menu name is submitted with the round score. If the name box is empty the
  server labels the entry `Player N`, where **N is the order in which unnamed
  players reached the board** (Player 1, Player 2, …).
- A score is sent only when it can reach the top 10 — the round-over rank shows
  `· · ·` while the write is in flight, `#n` once it lands, and `—` when it did
  not make the cut (no network write at all).
- Abandoned rounds (QUIT) and 0-point rounds never post.
- Leaderboard screen reads the live board on every open, and falls back to the
  last cached copy with an *Offline* note if the network fails.

## Plumbing
| Piece | Where |
| --- | --- |
| API | `api/leaderboard.js` — Vercel serverless function at `/api/leaderboard` |
| Read | `GET /api/leaderboard` → `{ board, players, updated }` |
| Write | `POST /api/leaderboard` `{ name, score, combo, acc, mode }` |
| Storage | `leaderboard.json` on the `db` branch of this repo |
| Secret | `GH_TOKEN` env var in Vercel (production + preview) |

The `db` branch only holds data, so a score write never triggers a deploy.
Reads go through the GitHub contents API; only top-10 scores cause a commit.
