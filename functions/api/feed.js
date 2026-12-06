import { allSolves, json } from "../../src/shared.js";

export const onRequestGet = async ({ env }) => {
  const solves = await allSolves(env);
  return json({ items: solves.slice(-12).reverse() });
};
