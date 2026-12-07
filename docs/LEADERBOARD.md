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

## When storage is unreachable
The board JSON lives on GitHub, so a write needs `GH_TOKEN` to be valid.
If a top-10 score cannot be stored:

1. the POST is retried once on the client,
2. if it still fails, the score is parked in `localStorage` (`whackamole.pending.v1`),
3. the round-over card shows `NOT SAVED` instead of a bare `—`,
4. the leaderboard screen shows `Your <score> is still syncing…`,
5. the next time the menu or the leaderboard opens, the score is sent again —
   so a player's name still reaches the board once storage works.

The API never returns a board it did not persist: `persisted:false` +
`qualified:false` means "keep your score and try later".

## Anti-abuse rules (round 21)
- **Plausibility**: the client also sends `hits` and `golds`; the API rejects a
  score above `hits x 10 x 3 + golds x 40 x 3` (400 `implausible score`), and
  absurd counts (hits > 60, golds > 30, golds > hits). Older clients that do not
  send the counters are still accepted (the check is skipped).
- **Throttle**: a best-effort in-memory guard — one write per player name per
  20 s, and at most 25 writes per warm lambda instance. Over the limit answers
  429 `slow down`. Not a security boundary, just a cheap spam guard.
- **Board cache**: `s-maxage=5, stale-while-revalidate=15`, so a new row shows
  up for other visitors in a few seconds instead of ~80.
- **Name required (round 22)**: the menu asks for a name on open, PLAY is
  disabled until one is typed, and `Game.start()` refuses without it (typing a
  name is the only way in). No anonymous rounds reach the board, so the
  `Player N` labelling is now only a server-side fallback.
- **Names**: the menu box starts empty. No name means the server labels the row
  `Player N` (one row per unnamed player, no more everyone-merges-into-`player`).
  A `player` name written by an older build is cleared on load.

## Storage backends (round 23)

`api/leaderboard.js` keeps every rule below but reads/writes through one `store`
object, so the database can be swapped without touching the API contract.
The first configured backend wins:

| # | Backend | Env vars | Notes |
| --- | --- | --- | --- |
| 1 | **Supabase Postgres** | `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | table `public.scores`, schema in `supabase/migrations/20261207000000_scores.sql` |
| 2 | Upstash / Vercel KV | `KV_REST_API_URL`, `KV_REST_API_TOKEN` | hash `whack:board`, one field per player |
| 3 | GitHub file (legacy) | `GH_TOKEN` | `leaderboard.json` on the `db` branch, offline fallback |

Live wiring (production + preview env vars in Vercel):
`SUPABASE_URL = https://cxunqtroojprrbvoepkh.supabase.co`,
`SUPABASE_SERVICE_ROLE_KEY = <service_role secret>`.
Supabase project `cxunqtroojprrbvoepkh` (ap-southeast-1) holds `public.scores`
with the four original rows (king 3085, LevSage 2265, Jackson 2025, FLUTON 175).

`GET /api/leaderboard` answers with `store: "supabase" | "kv" | "github"` so the
active backend is visible. A write answers `persisted:false` when the database
refused it — the client then keeps the score locally and re-sends it.

Supabase setup:
1. SQL editor → paste `supabase/migrations/20261207000000_scores.sql` → Run.
2. Project settings → API → copy the **service_role** key.
3. Vercel → project → Settings → Environment Variables →
   `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` (production + preview) → redeploy.
4. `GET /api/leaderboard` must answer `"store":"supabase"`.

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
