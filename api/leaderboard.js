/**
 * Fluton Whack — global Top 10 leaderboard (rewritten, Supabase only).
 *
 *   GET  /api/leaderboard   -> { board, players, updated, store }
 *   POST /api/leaderboard   -> { ok, qualified, improved, persisted, rank, name, best, board, store }
 *
 * Contract notes the client relies on:
 *   - `board` is always the current top 10, best round per player, best first
 *   - `persisted` says whether the server really holds the score that was sent
 *   - a refused score answers 200 + persisted:false (or 400 for a broken
 *     payload) and never claims a rank
 *
 * Storage: Supabase Postgres, table public.scores
 *   key text primary key (= lowercased player name), name, score, combo, acc,
 *   session, created_at
 * RLS lets the public read; writes only happen with the service-role key, which
 * lives in the Vercel environment and never in this file.
 */

const TOP = 10;
const TABLE = 'scores';

/* a 60 s classic round reaches ~100 bonks, so the ceiling is generous: it is
   here to stop a script asking for 20000, not to question an honest round */
const MAX_SCORE = 20000;
const MAX_HITS = 240;
const MAX_GOLDS = 60;
const BONK = 10;
const GOLD_BONK = 50;
const MAX_MULT = 3;

/* one round lasts at least 30 s, so 5 s can never block a real player */
const SPACING_MS = Number(process.env.SCORE_SPACING_MS || 5000);

/* ------------------------------------------------------------------ setup */

const URL_BASE = String(process.env.SUPABASE_URL || '').replace(/\/+$/, '');
const SERVICE_KEY = String(process.env.SUPABASE_SERVICE_ROLE_KEY || '');
const STORE = URL_BASE && SERVICE_KEY ? 'supabase' : 'none';

function reply(res, status, body, cache) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', cache || 'no-store');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.end(JSON.stringify(body));
}

/* ------------------------------------------------------------- text rules */

function cleanName(value) {
  return String(value == null ? '' : value)
    .replace(/[\u0000-\u001f<>&"']/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 12);
}

const keyOf = (name) => String(name || '').trim().toLowerCase();

/* ------------------------------------------------------------ validation */

/** true = believable, false = impossible, null = client sent no counters */
function plausible(score, hits, golds) {
  if (!Number.isFinite(hits) || !Number.isFinite(golds)) return null;
  if (hits < 1 || golds < 0 || golds > hits) return false;
  if (hits > MAX_HITS || golds > MAX_GOLDS) return false;
  // +25 % cushion: an honest round must never be refused, while a script asking
  // for 15000 out of 2 bonks stays far outside the envelope
  const ceiling = (hits * BONK * MAX_MULT + golds * (GOLD_BONK - BONK) * MAX_MULT) * 1.25;
  return score <= ceiling;
}

/* ------------------------------------------------------------ database io */

async function db(path, init) {
  if (STORE !== 'supabase') return { ok: false, status: 0, data: null };
  const headers = {
    apikey: SERVICE_KEY,
    Authorization: `Bearer ${SERVICE_KEY}`,
    'Content-Type': 'application/json'
  };
  if (init && init.headers) Object.assign(headers, init.headers);
  const res = await fetch(`${URL_BASE}/rest/v1/${path}`, { ...init, headers, cache: 'no-store' });
  const text = await res.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch (e) {
      data = null;
    }
  }
  return { ok: res.ok, status: res.status, data };
}

const ms = (iso) => {
  const t = Date.parse(iso);
  return Number.isFinite(t) ? t : 0;
};

const rowToEntry = (row) => ({
  name: row.name,
  score: Number(row.score) || 0,
  combo: Number(row.combo) || 0,
  acc: Number(row.acc) || 0,
  at: ms(row.created_at),
  session: row.session || null
});

const sortRows = (rows) =>
  rows.sort((a, b) => b.score - a.score || b.combo - a.combo || a.at - b.at).slice(0, TOP);

/** the top 10, best round per player (the primary key already guarantees it) */
async function readBoard() {
  const out = await db(
    `${TABLE}?select=name,score,combo,acc,session,created_at` +
      `&order=score.desc,combo.desc,created_at.asc&limit=${TOP}`
  );
  if (!out.ok) return { error: `read failed (${out.status})` };
  const board = sortRows((out.data || []).map(rowToEntry));
  return { board, updated: board.length ? Math.max(...board.map((r) => r.at)) : 0 };
}

/** this player's stored best, or null */
async function readOwn(key) {
  if (!key) return null;
  const out = await db(`${TABLE}?select=name,score,combo,acc,session,created_at&key=eq.${encodeURIComponent(key)}&limit=1`);
  if (!out.ok || !Array.isArray(out.data) || !out.data.length) return null;
  return rowToEntry(out.data[0]);
}

/** insert the row, or move an existing one up — never down */
async function writeScore(entry) {
  const out = await db(`${TABLE}?on_conflict=key`, {
    method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify([
      {
        key: keyOf(entry.name),
        name: entry.name,
        score: entry.score,
        combo: entry.combo,
        acc: entry.acc,
        session: entry.session || null
      }
    ])
  });
  if (!out.ok) return { ok: false, error: `write failed (${out.status})` };
  return { ok: true };
}

/* --------------------------------------------------------------- throttle */

/* per-name spacing, plus a burst cap. Best effort: a cold lambda starts empty,
   which only makes it more permissive, never less. */
const seen = new Map();
const BURST_MAX = 40;
const BURST_WINDOW = 10 * 60 * 1000;

function throttled(key, now) {
  const last = seen.get(key);
  if (last && now - last < SPACING_MS) return true;
  let recent = 0;
  for (const t of seen.values()) if (now - t < BURST_WINDOW) recent += 1;
  if (recent >= BURST_MAX && !last) return true;
  seen.set(key, now);
  if (seen.size > 800) for (const [k, t] of seen) if (now - t > BURST_WINDOW) seen.delete(k);
  return false;
}

/* --------------------------------------------------------------- handler */

module.exports = async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.statusCode = 204;
    return res.end();
  }

  if (STORE !== 'supabase') {
    return reply(res, 200, { board: [], players: 0, updated: 0, store: STORE, error: 'storage not configured' });
  }

  /* ----------------------------------------------------------- read board */
  if (req.method === 'GET') {
    const got = await readBoard();
    if (got.error) {
      return reply(res, 200, { board: [], players: 0, updated: 0, store: STORE, error: got.error });
    }
    return reply(
      res,
      200,
      { board: got.board, players: got.board.length, updated: got.updated, store: STORE },
      'public, s-maxage=3, stale-while-revalidate=10'
    );
  }

  if (req.method !== 'POST') return reply(res, 405, { ok: false, error: 'method not allowed' });

  /* --------------------------------------------------------------- input */
  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch (e) {
      body = null;
    }
  }
  if (!body || typeof body !== 'object') return reply(res, 400, { ok: false, error: 'bad body' });

  const score = Math.round(Number(body.score));
  if (!Number.isFinite(score) || score < 0 || score > MAX_SCORE) {
    return reply(res, 400, { ok: false, qualified: false, persisted: false, error: 'bad score', rank: null, board: [] });
  }

  const name = cleanName(body.name);
  const combo = Math.max(0, Math.min(9999, Math.round(Number(body.combo) || 0)));
  const acc = Math.max(0, Math.min(100, Math.round(Number(body.acc) || 0)));
  const num = (v) => (v === undefined || v === null ? NaN : Math.round(Number(v)));
  const hits = num(body.hits);
  const golds = num(body.golds);
  const session = String(body.session || '').slice(0, 40).replace(/[^\w.:-]/g, '') || null;

  // impossible payload: answer with the live board so the client can still show
  // the ranking, but persisted:false so it knows this round was not stored
  if (plausible(score, hits, golds) === false) {
    const live = await readBoard();
    return reply(res, 200, {
      ok: false,
      qualified: false,
      improved: false,
      persisted: false,
      error: 'implausible score',
      rank: null,
      name,
      board: live.board || [],
      store: STORE
    });
  }

  /* ------------------------------------------------- per-player decisions */
  const key = keyOf(name);
  const before = { board: [] };
  const own = key ? await readOwn(key) : null;
  const rankOf = (board, entryKey) => {
    const i = board.findIndex((r) => keyOf(r.name) === entryKey);
    return i < 0 ? null : i + 1;
  };

  if (!key) {
    const live = await readBoard();
    return reply(res, 200, {
      ok: true,
      qualified: false,
      improved: false,
      persisted: false,
      error: 'a name is required',
      rank: null,
      board: before.board,
      store: STORE
    });
  }

  if (own && score <= own.score) {
    // a name keeps its best round: nothing written, nothing lost
    const live = await readBoard();
    before.board = live.board || [];
    return reply(res, 200, {
      ok: true,
      qualified: true,
      improved: false,
      persisted: true,
      rank: rankOf(before.board, key),
      name: own.name,
      best: own.score,
      board: before.board,
      store: STORE
    });
  }

  if (score <= 0) {
    const live = await readBoard();
    before.board = live.board || [];
    return reply(res, 200, {
      ok: true,
      qualified: false,
      improved: false,
      persisted: true,
      rank: rankOf(before.board, key),
      name: own ? own.name : name,
      best: own ? own.score : 0,
      board: before.board,
      store: STORE
    });
  }

  if (throttled(key, Date.now())) {
    const live = await readBoard();
    before.board = live.board || [];
    return reply(res, 429, {
      ok: false,
      qualified: false,
      improved: false,
      persisted: false,
      error: 'slow down',
      rank: null,
      board: before.board,
      store: STORE
    });
  }

  /* ---------------------------------------------------------------- write */
  const wrote = await writeScore({ name, score, combo, acc, session });

  if (!wrote.ok) {
    const live = await readBoard();
    return reply(res, 200, {
      ok: false,
      qualified: false,
      improved: false,
      persisted: false,
      error: wrote.error,
      rank: null,
      name,
      board: live.board || [],
      store: STORE
    });
  }

  // read back once, so the answer carries exactly what the table now holds
  const after = await readBoard();
  const board = after.board || [];
  return reply(res, 200, {
    ok: true,
    qualified: board.some((r) => keyOf(r.name) === key),
    improved: true,
    persisted: true,
    rank: rankOf(board, key),
    name,
    best: score,
    board,
    store: STORE
  });
};
