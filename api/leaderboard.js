/**
 * Fluton Whack — global Top 10 leaderboard.
 *
 * GET  /api/leaderboard        -> { board: [...], players: n, updated: ts, store }
 * POST /api/leaderboard        -> { ok, rank, qualified, persisted, board }
 *
 * Storage backend is pluggable (`store` below):
 *   1. Supabase Postgres  — SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY, table public.scores
 *   2. Upstash / Vercel KV — KV_REST_API_URL + KV_REST_API_TOKEN
 *   3. GitHub file        — GH_TOKEN + `db` branch (legacy fallback)
 * The first configured backend wins, so swapping databases needs no API change.
 */

const TOP = 10;
const MAX_SCORE = 20000;

// sanity limits. A 60 s classic round really can reach ~100 hits (the top score
// on the board is 3085), so these bounds are generous on purpose: the check is
// there to stop a script typing 20000, not to second-guess an honest round.
const MAX_HITS = 220;
const MAX_GOLDS = 60;
const BONK = 10; // base points per cat
const GOLD_BONK = 50;
const MULT = 3; // highest combo multiplier
const TABLE = 'scores';

const OWNER = 'levsage';
const REPO = 'Fluton-Jump';
const BRANCH = 'db';
const FILE = 'leaderboard.json';
const GHAPI = 'https://api.github.com';

/* ---------------------------------------------------------------- helpers */

function json(res, status, body, cache) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', cache || 'no-store');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.end(JSON.stringify(body));
}

function cleanName(raw) {
  const s = String(raw == null ? '' : raw)
    .replace(/[\u0000-\u001f<>&"']/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 12);
  return s;
}

// one row per player: the same name keeps only its best score
function dedupe(board) {
  const best = new Map();
  for (const row of board) {
    const key = String(row.name || '').trim().toLowerCase();
    const prev = best.get(key);
    if (
      !prev ||
      row.score > prev.score ||
      (row.score === prev.score && (row.combo || 0) > (prev.combo || 0))
    ) {
      best.set(key, prev && prev.score === row.score ? { ...row, at: prev.at } : row);
    }
  }
  return Array.from(best.values());
}

function sortBoard(board) {
  return dedupe(board)
    .sort((a, b) => b.score - a.score || b.combo - a.combo || a.at - b.at)
    .slice(0, TOP);
}

// best-effort in-memory throttle: one write per name per 20 s
const recent = new Map();
// one round takes 60 s, so a genuine player never hits this; it is tunable
// the shortest real round is 30 s, so 5 s never blocks an honest player
const SPACING_MS = Number(process.env.SCORE_SPACING_MS || 5000);
const BURST_WINDOW_MS = 10 * 60 * 1000;
const BURST_MAX = 25;

function rateLimit(key, count) {
  const now = Date.now();
  const last = recent.get(key);
  if (last && now - last < SPACING_MS) return false;
  if (count >= BURST_MAX) return false;
  recent.set(key, now);
  if (recent.size > 500) {
    for (const [k, t] of recent) if (now - t > BURST_WINDOW_MS) recent.delete(k);
  }
  return true;
}

// the client sends hits + golds, so an impossible score is rejected outright
function plausible(score, hits, golds) {
  if (!Number.isFinite(hits) || !Number.isFinite(golds)) return null; // unspecified: allow
  if (hits < 0 || golds < 0 || golds > hits) return false;
  if (hits > MAX_HITS || golds > MAX_GOLDS) return false;
  const max = Math.round(hits * BONK * MULT + golds * (GOLD_BONK - BONK) * MULT);
  return score <= max;
}

/* ------------------------------------------------------------- supabase */

const SB_URL = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
const SB_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

function supabaseConfigured() {
  return Boolean(SB_URL && SB_KEY);
}

async function sb(path, init) {
  const r = await fetch(`${SB_URL}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: SB_KEY,
      Authorization: `Bearer ${SB_KEY}`,
      'Content-Type': 'application/json',
      ...(init && init.headers)
    },
    cache: 'no-store'
  });
  const text = await r.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch (e) {
    data = null;
  }
  return { ok: r.ok, status: r.status, data };
}

const store = {
  name: supabaseConfigured() ? 'supabase' : process.env.KV_REST_API_URL ? 'kv' : process.env.GH_TOKEN ? 'github' : 'none',

  /* read the board -------------------------------------------------- */
  async read() {
    if (this.name === 'supabase') {
      const r = await sb(
        `${TABLE}?select=name,score,combo,acc,session,created_at&order=score.desc,combo.desc,created_at.asc&limit=200`
      );
      if (!r.ok) return { error: `supabase read ${r.status}` };
      const board = (r.data || []).map((row) => ({
        name: row.name,
        score: row.score,
        combo: row.combo,
        acc: row.acc,
        at: toMs(row.created_at),
        session: row.session
      }));
      return { board: sortBoard(board), updated: board.length ? board[0].at : 0 };
    }

    if (this.name === 'kv') {
      const url = `${process.env.KV_REST_API_URL}/hgetall/whack:board`;
      const r = await fetch(url, {
        headers: { Authorization: `Bearer ${process.env.KV_REST_API_TOKEN}` },
        cache: 'no-store'
      });
      if (!r.ok) return { error: `kv read ${r.status}` };
      const d = await r.json();
      const flat = (d && d.result) || [];
      const rows = [];
      for (let i = 0; i + 1 < flat.length; i += 2) {
        try {
          rows.push(JSON.parse(flat[i + 1]));
        } catch (e) {
          /* skip */
        }
      }
      return { board: sortBoard(rows), updated: rows.length ? Math.max(...rows.map((x) => x.at || 0)) : 0 };
    }

    if (this.name === 'github') return readGithub();

    return { error: 'storage not configured' };
  },

  /* add (or replace) one player's best round ------------------------ */
  async write(entry) {
    if (this.name === 'supabase') {
      // upsert on the lowercased name: the row only moves up
      const r = await sb(`${TABLE}?on_conflict=key`, {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
        body: JSON.stringify([
          {
            key: entry.name.toLowerCase(),
            name: entry.name,
            score: entry.score,
            combo: entry.combo,
            acc: entry.acc,
            session: entry.session
          }
        ])
      });
      if (!r.ok) return { ok: false, error: `supabase write ${r.status}` };
      return { ok: true };
    }

    if (this.name === 'kv') {
      const kvUrl = process.env.KV_REST_API_URL;
      const auth = { Authorization: `Bearer ${process.env.KV_REST_API_TOKEN}`, 'Content-Type': 'application/json' };
      const url = `${kvUrl}/hset/whack:board/${encodeURIComponent(entry.name.toLowerCase())}`;
      const r = await fetch(url, { method: 'POST', headers: auth, body: JSON.stringify(entry) });
      if (!r.ok) return { ok: false, error: `kv write ${r.status}` };
      return { ok: true };
    }

    if (this.name === 'github') {
      const current = await readGithub();
      const board = sortBoard((current.board || []).concat([entry]));
      const saved = await writeGithub({ board, counter: current.counter || 0, updated: Date.now() });
      return { ok: saved };
    }

    return { ok: false, error: 'storage not configured' };
  }
};

function toMs(v) {
  const t = Date.parse(v);
  return Number.isFinite(t) ? t : Date.now();
}

/* -------------------------------------------------------- github (legacy) */

async function readGithub() {
  const token = process.env.GH_TOKEN;
  const headers = { 'User-Agent': 'flutonwhack-leaderboard' };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
    headers.Accept = 'application/vnd.github.raw';
    try {
      const r = await fetch(`${GHAPI}/repos/${OWNER}/${REPO}/contents/${FILE}?ref=${BRANCH}&t=${Date.now()}`, {
        headers,
        cache: 'no-store'
      });
      if (r.ok) return parseGithub(await r.text());
    } catch (e) {
      /* fall through to the public copy */
    }
  }
  try {
    const r = await fetch(
      `https://raw.githubusercontent.com/${OWNER}/${REPO}/${BRANCH}/${FILE}?t=${Date.now()}`,
      { cache: 'no-store' }
    );
    if (!r.ok) return { board: [], counter: 0, updated: 0 };
    return parseGithub(await r.text());
  } catch (e) {
    return { board: [], counter: 0, updated: 0 };
  }
}

function parseGithub(text) {
  let d;
  try {
    d = JSON.parse(text);
  } catch (e) {
    return { board: [], counter: 0, updated: 0 };
  }
  return {
    board: Array.isArray(d.board) ? d.board.slice(0, TOP) : [],
    counter: Number.isFinite(d.counter) ? d.counter : 0,
    updated: Number.isFinite(d.updated) ? d.updated : 0
  };
}

async function writeGithub(data) {
  const token = process.env.GH_TOKEN;
  if (!token) return false;
  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'Content-Type': 'application/json',
    'User-Agent': 'flutonwhack-leaderboard'
  };
  const body = JSON.stringify(data, null, 0) + '\n';
  for (let attempt = 0; attempt < 3; attempt++) {
    const head = await fetch(`${GHAPI}/repos/${OWNER}/${REPO}/contents/${FILE}?ref=${BRANCH}`, { headers });
    let sha = null;
    if (head.ok) sha = (await head.json()).sha;
    else if (head.status !== 404) return false;
    const put = await fetch(`${GHAPI}/repos/${OWNER}/${REPO}/contents/${FILE}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({
        message: `leaderboard: ${data.board.length} entries`,
        content: Buffer.from(body, 'utf8').toString('base64'),
        branch: BRANCH,
        ...(sha ? { sha } : {})
      })
    });
    if (put.ok) return true;
    if (put.status !== 409 && put.status !== 422) return false;
  }
  return false;
}

/* --------------------------------------------------------------- handlers */

module.exports = async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.statusCode = 204;
    return res.end();
  }

  /* --------------------------------------------------------------- read */
  if (req.method === 'GET') {
    const data = await store.read();
    if (data.error) {
      return json(res, 200, { board: [], players: 0, updated: 0, store: store.name, error: data.error }, 'no-store');
    }
    return json(
      res,
      200,
      { board: data.board, players: data.board.length, updated: data.updated, store: store.name },
      'public, s-maxage=5, stale-while-revalidate=15'
    );
  }

  /* -------------------------------------------------------------- write */
  if (req.method !== 'POST') return json(res, 405, { error: 'method not allowed' });

  let payload = req.body;
  if (typeof payload === 'string') {
    try {
      payload = JSON.parse(payload);
    } catch (e) {
      payload = null;
    }
  }
  if (!payload || typeof payload !== 'object') return json(res, 400, { error: 'bad body' });

  const rawScore = Math.round(Number(payload.score));
  if (!Number.isFinite(rawScore) || rawScore < 0 || rawScore > MAX_SCORE) {
    return json(res, 400, { error: 'bad score' });
  }
  const score = Math.max(0, Math.min(MAX_SCORE, rawScore));
  const combo = Math.max(0, Math.min(9999, Math.round(Number(payload.combo) || 0)));
  const acc = Math.max(0, Math.min(100, Math.round(Number(payload.acc) || 0)));
  const hits = payload.hits === undefined || payload.hits === null ? NaN : Math.round(Number(payload.hits));
  const golds = payload.golds === undefined || payload.golds === null ? NaN : Math.round(Number(payload.golds));
  const given = cleanName(payload.name);
  const session = String(payload.session || '').slice(0, 40).replace(/[^\w.:-]/g, '');

  if (plausible(score, hits, golds) === false) {
    // the client keeps the score and shows "not saved" instead of a fake rank
    return json(res, 400, {
      ok: false,
      qualified: false,
      persisted: false,
      error: 'implausible score',
      rank: null,
      board: []
    });
  }

  const read = await store.read();
  if (read.error) {
    return json(res, 500, { ok: false, qualified: false, persisted: false, error: read.error, rank: null, board: [] });
  }
  const current = read.board || [];

  const playerKey = (given || 'anon').toLowerCase();
  if (!rateLimit(playerKey, recent.size)) {
    return json(res, 429, { ok: false, qualified: false, error: 'slow down', rank: null, board: current });
  }

  // a name already on the board keeps only its best round
  const own = given ? current.find((r) => String(r.name || '').trim().toLowerCase() === given.toLowerCase()) : null;
  if (own && score <= own.score) {
    return json(res, 200, {
      ok: true,
      qualified: false,
      improved: false,
      persisted: true,
      rank: current.indexOf(own) + 1,
      name: own.name,
      best: own.score,
      board: current,
      store: store.name
    });
  }

  // no git/DB write at all when the score cannot reach the cut
  const cut = current.length < TOP ? 0 : current[current.length - 1].score;
  if (current.length >= TOP && score < cut) {
    return json(res, 200, { ok: true, qualified: false, rank: null, name: null, board: current, store: store.name });
  }

  // unnamed rounds should not exist any more; keep a label for old clients
  const name = given || `Player ${current.length + 1}`;
  const entry = { name, score, combo, acc, at: Date.now(), ...(session ? { session } : {}) };

  const wrote = await store.write(entry);
  if (!wrote.ok) {
    return json(res, 200, {
      ok: true,
      qualified: false,
      persisted: false,
      error: wrote.error || 'storage refused the write',
      rank: null,
      name,
      board: current,
      store: store.name
    });
  }

  // read back so the client sees exactly what is stored
  const after = await store.read();
  const board = after.board || [];
  const rank = board.findIndex((r) => String(r.name || '').trim().toLowerCase() === name.toLowerCase()) + 1;

  return json(res, 200, {
    ok: true,
    qualified: rank > 0,
    persisted: true,
    rank: rank > 0 ? rank : null,
    name,
    board,
    store: store.name
  });
};
