import { boardState, json } from "../../src/shared.js";

export const onRequestGet = async ({ env }) => {
  const state = await boardState(env);
  return json({ items: state.recent, active: state.active, total: state.total });
};
