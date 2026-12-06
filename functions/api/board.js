import { boardState, json } from "../../src/shared.js";

/**
 * Everything the live panel needs in one read: the board, how many people
 * have each challenge, who solved something in the last hour, and the last
 * twelve solves.
 */
export const onRequestGet = async ({ env }) => {
  return json(await boardState(env));
};
