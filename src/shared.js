/**
 * Shared helpers for the BANDILA API routes.
 *
 * The worker checks a flag against a table of hashes. The plaintext flag
 * never leaves the generator, the page only ever gets the ciphertext, and the
 * board lives in Workers KV.
 */

import FLAGS from "./flags.js";

const ATTEMPT_KEY = "attempt:";
const SOLVE_KEY = "solve:";
// The marker that a handle already solved a challenge lives under its own
// prefix, so it never turns up in the list of solves.
const SEEN_KEY = "seen:";

export const HANDLES = /^[A-Za-z0-9_.-]{2,24}$/;

/** sha256 of a string, hex. */
export async function sha256(text) {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}

/** Rate limit: a handful of tries per minute per address. */
export async function tooManyTries(ip, env) {
  const key = ATTEMPT_KEY + ip;
  const count = Number((await env.SCORES.get(key)) || 0);
  if (count >= 30) return true;
  await env.SCORES.put(key, String(count + 1), { expirationTtl: 120 });
  return false;
}

export async function recordSolve(challengeId, handle, points, env) {
  const now = Date.now();
  await env.SCORES.put(
    `${SOLVE_KEY}${now}:${challengeId}:${handle}`,
    JSON.stringify({ challengeId, handle, points, at: now }),
    { expirationTtl: 60 * 60 * 24 * 30 },
  );
}

export async function allSolves(env) {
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

export async function leaderboardRows(solves) {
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

export function knownFlag(id) {
  return FLAGS[id];
}

export { FLAGS, SEEN_KEY, SOLVE_KEY };
