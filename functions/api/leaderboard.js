import { boardState, json } from "../../src/shared.js";

export const onRequestGet = async ({ env }) => {
  const state = await boardState(env);
  return json({ rows: state.rows, solves: state.total });
};
