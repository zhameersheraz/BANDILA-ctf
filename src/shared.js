/**
 * Shared helpers for the BANDILA API routes.
 *
 * The board lives in D1, not KV. KV reads are eventually consistent, so a
 * solve could sit unseen for a minute and the live feed would lie about
 * being live. D1 reads its own writes straight away, so the feed is true the
 * moment a flag is accepted.
 *
 * The worker checks a flag against a table of hashes. The plaintext flag
 * never leaves the generator, the page only ever gets the ciphertext.
 */

import FLAGS from "./flags.js";

/** Tries per minute per address, held in the isolate. */
const attempts = new Map();
const WINDOW = 60_000;
const MAX_TRIES = 30;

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

/** A handful of tries per minute per address. */
export function tooManyTries(ip) {
  const now = Date.now();
  const row = attempts.get(ip);
  if (!row || now - row.at > WINDOW) {
    attempts.set(ip, { n: 1, at: now });
    return false;
  }
  row.n += 1;
  attempts.set(ip, row);
  return row.n > MAX_TRIES;
}

/**
 * Record a solve. The unique index on challenge and handle is what stops a
 * handle taking the same challenge twice, so a duplicate insert throws and
 * the caller turns that into a 409.
 */
export async function recordSolve(env, challengeId, handle, points) {
  await env.SCORES
    .prepare(
      "INSERT INTO solves (challenge, handle, points, at) VALUES (?, ?, ?, ?)",
    )
    .bind(challengeId, handle, points, Date.now())
    .run();
}

/** The board, the per challenge counts and the last twelve solves. */
export async function boardState(env) {
  const [rows, counts, active, recent, total] = await Promise.all([
    env.SCORES
      .prepare(
        `SELECT handle,
                SUM(points) AS points,
                COUNT(*) AS solved,
                GROUP_CONCAT(challenge) AS challenges
           FROM solves
          GROUP BY handle
          ORDER BY points DESC, handle ASC`,
      )
      .all(),
    env.SCORES
      .prepare(
        "SELECT challenge, COUNT(*) AS n FROM solves GROUP BY challenge",
      )
      .all(),
    env.SCORES
      .prepare("SELECT COUNT(DISTINCT handle) AS n FROM solves WHERE at > ?")
      .bind(Date.now() - 3600_000)
      .all(),
    env.SCORES
      .prepare(
        "SELECT challenge, handle, points, at FROM solves ORDER BY at DESC LIMIT 12",
      )
      .all(),
    env.SCORES.prepare("SELECT COUNT(*) AS n FROM solves").all(),
  ]);

  const byChallenge = {};
  for (const row of counts.results) byChallenge[row.challenge] = row.n;

  return {
    rows: rows.results.map((r) => ({
      handle: r.handle,
      points: r.points,
      solved: r.solved,
      challenges: (r.challenges || "").split(",").filter(Boolean).sort(),
    })),
    counts: byChallenge,
    active: active.results[0]?.n || 0,
    recent: recent.results,
    total: total.results[0]?.n || 0,
  };
}

export { FLAGS };
