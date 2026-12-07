/**
 * Fluton Whack — global Top 10 leaderboard.
 *
 * GET  /api/leaderboard        -> { board: [...], players: n, updated: ts }
 * POST /api/leaderboard        -> { ok, rank, qualified, board }
 *
 * Storage: leaderboard.json on the `db` branch of the same GitHub repo.
 * Reads are public (raw.githubusercontent). Writes use a token in GH_TOKEN.
 * The repo is only touched when a score actually reaches the Top 10, so the
 * number of git commits stays tiny.
 */

const OWNER = 'levsage';
const REPO = 'Fluton-Jump';
const BRANCH = 'db';
const FILE = 'leaderboard.json';
const TOP = 10;
const MAX_SCORE = 20000;

// sanity limits: a 60 s classic round is ~50 hits, gold cats pay 50 x3
const MAX_HITS = 60;
const MAX_GOLDS = 30;
const BONK = 10; // base points per cat
const GOLD_BONK = 50;
const MULT = 3; // highest combo multiplier

const GH = 'https://api.github.com';
const API = `${GH}/repos/${OWNER}/${REPO}`;

const EMPTY = { board: [], counter: 0, updated: 0 };

/* ---------------------------------------------------------------- helpers */

function json(res, status, body, cache) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', cache || 'no-store');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.end(JSON.stringify(body));
}

async function readData(token) {
  const headers = { 'User-Agent': 'flutonwhack-leaderboard' };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
    headers.Accept = 'application/vnd.github.raw';
  }
  // 1) authenticated API read (never cached) when a token exists
  if (token) {
    try {
      const r = await fetch(`${API}/contents/${FILE}?ref=${BRANCH}&t=${Date.now()}`, {
        headers,
        cache: 'no-store'
      });
      if (r.ok) return parse(await r.text());
      if (r.status !== 404) throw new Error('api ' + r.status);
      return { ...EMPTY };
    } catch (e) {
      /* fall through to the public CDN copy */
    }
  }
  // 2) public raw read (CDN can lag a few minutes)
  try {
    const url = `https://raw.githubusercontent.com/${OWNER}/${REPO}/${BRANCH}/${FILE}?t=${Date.now()}`;
    const r = await fetch(url, { cache: 'no-store' });
    if (!r.ok) return { ...EMPTY };
    return parse(await r.text());
  } catch (e) {
    return { ...EMPTY };
  }
}

function parse(text) {
  let d;
  try {
    d = JSON.parse(text);
  } catch (e) {
    return { ...EMPTY };
  }
  return {
    board: Array.isArray(d.board) ? d.board.slice(0, TOP) : [],
    counter: Number.isFinite(d.counter) ? d.counter : 0,
    updated: Number.isFinite(d.updated) ? d.updated : 0
  };
}

async function writeData(data, token) {
  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'Content-Type': 'application/json',
    'User-Agent': 'flutonwhack-leaderboard'
  };
  const body = JSON.stringify(data, null, 0) + '\n';

  for (let attempt = 0; attempt < 3; attempt++) {
    const head = await fetch(`${API}/contents/${FILE}?ref=${BRANCH}`, { headers });
    let sha = null;
    if (head.ok) {
      const meta = await head.json();
      sha = meta.sha;
    } else if (head.status !== 404) {
      // 403 / 401 — token cannot write, bail out early
      return false;
    }

    const put = await fetch(`${API}/contents/${FILE}`, {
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
    // sha clash → another player wrote first, re-read and retry
  }
  return false;
}

function cleanName(raw) {
  const s = String(raw == null ? '' : raw)
    .replace(/[\u0000-\u001f<>&"'`]/g, '')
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
      // keep the older timestamp when it is a tie so ordering stays stable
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

/* ----------------------------------------------------------- rate limiting */

// Best-effort in-memory throttle: a warm lambda instance remembers the last
// writes. It is not a security boundary (instances are recycled), just a cheap
// guard against a script hammering the endpoint.
const recent = new Map();
const SPACING_MS = 20 * 1000; // per player
const BURST_WINDOW_MS = 10 * 60 * 1000;
const BURST_MAX = 25; // writes per warm instance

function rateLimit(key, all) {
  const now = Date.now();
  const last = recent.get(key);
  if (last && now - last < SPACING_MS) return false;
  if (all.length >= BURST_MAX) return false;
  recent.set(key, now);
  if (recent.size > 500) {
    for (const [k, t] of recent) if (now - t > BURST_WINDOW_MS) recent.delete(k);
  }
  return true;
}

/* --------------------------------------------------------- plausibility */

// The client sends hits + golds too, so an obviously impossible combination
// (a top-10 score with two hits) is rejected instead of awarded first place.
function plausible(score, hits, golds) {
  if (!Number.isFinite(hits) || !Number.isFinite(golds)) return null; // unspecified: allow
  if (hits < 0 || golds < 0 || golds > hits) return false;
  if (hits > MAX_HITS || golds > MAX_GOLDS) return false;
  const max = Math.round(hits * BONK * MULT + golds * (GOLD_BONK - BONK) * MULT);
  return score <= max;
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

  /* ------------------------------------------------------------- read */
  if (req.method === 'GET') {
    const data = await readData(process.env.GH_TOKEN);
    return json(
      res,
      200,
      { board: sortBoard(data.board), players: data.counter, updated: data.updated },
      'public, s-maxage=5, stale-while-revalidate=15'
    );
  }

  /* ------------------------------------------------------------ write */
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

  const token = process.env.GH_TOKEN;
  if (!token) return json(res, 500, { error: 'storage not configured' });

  const data = await readData(token);
  const current = sortBoard(data.board);
  let counter = data.counter;
  const burst = Array.from(recent.values());

  // a name already on the board keeps only its highest score
  const own = given
    ? current.find((r) => String(r.name || '').trim().toLowerCase() === given.toLowerCase())
    : null;
  if (own && score <= own.score) {
    // not their best — the board keeps their old row, rank points at it
    return json(res, 200, {
      ok: true,
      qualified: false,
      improved: false,
      rank: current.indexOf(own) + 1,
      name: own.name,
      best: own.score,
      board: current
    });
  }

  // cheap pre-check: no git write at all when the score cannot reach the cut
  const cut = current.length < TOP ? 0 : current[current.length - 1].score;
  const needsWrite = current.length < TOP || score >= cut;
  if (!needsWrite) {
    return json(res, 200, { ok: true, qualified: false, rank: null, name: null, board: current });
  }

  const plausibleOk = plausible(score, hits, golds);
  if (plausibleOk === false) {
    return json(res, 400, { ok: false, qualified: false, error: 'implausible score', rank: null, board: current });
  }

  const playerKey = (given || 'anon').toLowerCase();
  if (!rateLimit(playerKey, burst)) {
    return json(res, 429, { ok: false, qualified: false, error: 'slow down', rank: null, board: current });
  }

  // unnamed players get a stable, sequential label: "Player 12"
  const name = given || `Player ${counter + 1}`;
  if (!given) counter += 1;

  const entry = { name, score, combo, acc, at: Date.now() };
  const board = sortBoard(current.concat([entry]));
  const idx = board.findIndex((r) => r.at === entry.at && r.score === score && r.name === name);
  const rank = idx < 0 ? null : idx + 1;

  if (rank === null) {
    // did not survive the cut after all
    return json(res, 200, { ok: true, qualified: false, rank: null, name, board: current });
  }

  const saved = await writeData({ board, counter, updated: Date.now() }, token);
  if (!saved) {
    // storage refused the write: never hand back a board that only exists in RAM,
    // the client keeps the score and sends it again later
    return json(res, 200, {
      ok: true,
      qualified: false,
      persisted: false,
      error: 'storage',
      rank: null,
      name,
      board: current
    });
  }
  return json(res, 200, {
    ok: true,
    qualified: true,
    persisted: true,
    rank,
    name,
    board,
    players: counter
  });
};
