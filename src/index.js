/**
 * PASOK, a weekly CTF league.
 *
 * The worker does three things and serves everything else as a static asset.
 *
 *   POST /api/solve      check a flag against the hash table and record it
 *   GET  /api/leaderboard  who has solved what, and how many points
 *   GET  /api/feed       the solves as they happen
 *
 * The flags themselves are never sent to the browser. Only the sha256 of each
 * flag lives here, and the challenge page only ever gets the ciphertext.
 */

import FLAGS from "./flags.js";

const HANDLES = /^[A-Za-z0-9_.-]{2,24}$/;
const ATTEMPT_KEY = "attempt:";
const SOLVE_KEY = "solve:";
// The marker that a handle already solved a challenge lives under its own
// prefix, so it never turns up in the list of solves.
const SEEN_KEY = "seen:";

/** sha256 of a string, hex. */
async function sha256(text) {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/** Trim, so a pasted flag with spaces around it still works. */
function normalise(flag) {
  return String(flag || "").trim();
}

async function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}

/** Rate limit: a handful of tries per minute per address. */
async function tooManyTries(ip, env) {
  const key = ATTEMPT_KEY + ip;
  const count = Number((await env.SCORES.get(key)) || 0);
  if (count >= 30) return true;
  await env.SCORES.put(key, String(count + 1), { expirationTtl: 120 });
  return false;
}

async function recordSolve(challengeId, handle, points, env) {
  const now = Date.now();
  const key = `${SOLVE_KEY}${now}:${challengeId}:${handle}`;
  await env.SCORES.put(
    key,
    JSON.stringify({ challengeId, handle, points, at: now }),
    { expirationTtl: 60 * 60 * 24 * 30 },
  );
}

async function allSolves(env) {
  const list = await env.SCORES.list({ prefix: SOLVE_KEY, limit: 1000 });
  const items = [];
  for (const key of list.keys) {
    const raw = await env.SCORES.get(key.name);
    if (!raw) continue;
    try {
      const item = JSON.parse(raw);
      // anything under this prefix that is not a solve is not a solve
      if (item && typeof item === "object" && item.handle) items.push(item);
    } catch {
      // a write that did not land is not worth a crash
    }
  }
  items.sort((a, b) => a.at - b.at);
  return items;
}

async function leaderboard(solves) {
  const byHandle = new Map();
  for (const s of solves) {
    const row = byHandle.get(s.handle) || { handle: s.handle, points: 0, solved: [] };
    row.points += s.points;
    row.solved.push(s.challengeId);
    byHandle.set(s.handle, row);
  }
  return [...byHandle.values()]
    .map((r) => ({ ...r, solved: r.solved.sort() }))
    .sort((a, b) => b.points - a.points || a.handle.localeCompare(b.handle));
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/solve") return handleSolve(request, env);
    if (url.pathname === "/api/leaderboard") return handleLeaderboard(env);
    if (url.pathname === "/api/feed") return handleFeed(env);

    return env.ASSETS.fetch(request);
  },
};

async function handleSolve(request, env) {
  if (request.method !== "POST") return json({ error: "post only" }, 405);

  const ip =
    request.headers.get("cf-connecting-ip") ||
    request.headers.get("x-forwarded-for") ||
    "unknown";

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "bad json" }, 400);
  }

  const id = String(body.id || "");
  const handle = String(body.handle || "").trim();
  const flag = normalise(body.flag);

  if (!FLAGS[id]) return json({ error: "unknown challenge" }, 400);
  if (!HANDLES.test(handle)) {
    return json({ error: "handle must be 2 to 24 letters, digits, dot, dash or underscore" }, 400);
  }
  if (!flag) return json({ error: "no flag given" }, 400);
  if (await tooManyTries(ip, env)) {
    return json({ error: "too many tries, wait a minute" }, 429);
  }

  const expected = FLAGS[id];
  const given = await sha256(flag);

  // One solve per handle per challenge.
  const seen = await env.SCORES.get(`${SEEN_KEY}${id}:${handle}`);
  if (seen) return json({ error: "you already solved this one" }, 409);

  if (given !== expected) {
    return json({ ok: false, error: "not that one" }, 200);
  }

  const manifest = await env.ASSETS.fetch(
    new Request(new URL("/data/drop.json", request.url)),
  );
  const drop = await manifest.json();
  const challenge = drop.challenges.find((c) => c.id === id);
  const points = challenge ? challenge.points : 100;

  await env.SCORES.put(`${SEEN_KEY}${id}:${handle}`, String(Date.now()), {
    expirationTtl: 60 * 60 * 24 * 400,
  });
  await recordSolve(id, handle, points, env);

  return json({ ok: true, points, total: drop.total_points });
}

async function handleLeaderboard(env) {
  const solves = await allSolves(env);
  return json({ rows: await leaderboard(solves), solves: solves.length });
}

async function handleFeed(env) {
  const solves = await allSolves(env);
  const last = solves.slice(-12).reverse();
  return json({ items: last });
}
