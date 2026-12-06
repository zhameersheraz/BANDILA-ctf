import { allSolves, json, leaderboardRows } from "../../src/shared.js";

export const onRequestGet = async ({ env }) => {
  const solves = await allSolves(env);
  return json({ rows: await leaderboardRows(solves), solves: solves.length });
};
