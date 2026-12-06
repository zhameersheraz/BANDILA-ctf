import {
  FLAGS,
  HANDLES,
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
  if (tooManyTries(ip)) {
    return json({ error: "too many tries, wait a minute" }, 429);
  }

  if ((await sha256(flag)) !== FLAGS[id]) {
    return json({ ok: false, error: "not that one" }, 200);
  }

  const manifest = await env.ASSETS.fetch(
    new Request(new URL("/data/drop.json", request.url)),
  );
  const drop = await manifest.json();
  const challenge = drop.challenges.find((c) => c.id === id);
  const points = challenge ? challenge.points : 100;

  try {
    await recordSolve(env, id, handle, points);
  } catch (err) {
    // the unique index refused it, this handle already has this one
    const message = String(err);
    if (message.includes("UNIQUE") || message.includes("constraint")) {
      return json({ error: "you already solved this one" }, 409);
    }
    return json({ error: "could not record the solve" }, 500);
  }

  return json({ ok: true, points, total: drop.total_points });
};
