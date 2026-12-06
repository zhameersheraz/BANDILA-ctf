import {
  FLAGS,
  HANDLES,
  SEEN_KEY,
  json,
  recordSolve,
  sha256,
  tooManyTries,
} from "../../src/shared.js";

export const onRequestPost = async ({ request, env }) => {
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
  const flag = String(body.flag || "").trim();

  if (!FLAGS[id]) return json({ error: "unknown challenge" }, 400);
  if (!HANDLES.test(handle)) {
    return json(
      { error: "handle must be 2 to 24 letters, digits, dot, dash or underscore" },
      400,
    );
  }
  if (!flag) return json({ error: "no flag given" }, 400);
  if (await tooManyTries(ip, env)) {
    return json({ error: "too many tries, wait a minute" }, 429);
  }

  // One solve per handle per challenge.
  const seen = await env.SCORES.get(`${SEEN_KEY}${id}:${handle}`);
  if (seen) return json({ error: "you already solved this one" }, 409);

  if ((await sha256(flag)) !== FLAGS[id]) {
    return json({ ok: false, error: "not that one" }, 200);
  }

  const manifest = await env.ASSETS.fetch(
    new Request(new URL("/data/drop.json", request.url)),
  );
  const drop = await manifest.json();
  const challenge = drop.challenges.find((c) => c.id === id);
  const points = challenge ? challenge.points : 100;

  await env.SCORES.put(`${SEEN_KEY}${id}:${handle}`, String(Date.now()), {
    expirationTtl: 60 * 60 * 24 * 30,
  });
  await recordSolve(id, handle, points, env);

  return json({ ok: true, points, total: drop.total_points });
};
