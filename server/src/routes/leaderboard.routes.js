import jwt from "jsonwebtoken";
import { Router } from "express";
import { env } from "../config/env.js";
import { users } from "../data/store.js";
import { buildLeaderboard } from "../services/leaderboard.service.js";

export const leaderboardRouter = Router();

function resolveCurrentUser(req) {
  const header = req.headers.authorization;
  const token = header?.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return null;

  try {
    const payload = jwt.verify(token, env.jwtSecret);
    return users.find((user) => user.id === payload.sub) ?? null;
  } catch (_error) {
    return null;
  }
}

leaderboardRouter.get("/", (req, res) => {
  const currentUser = resolveCurrentUser(req);
  const scope = req.query.scope === "month" ? "month" : "all";
  const shelterId = req.query.shelterId ? String(req.query.shelterId) : undefined;

  return res.json(
    buildLeaderboard({
      scope,
      shelterId,
      currentUserId: currentUser?.id
    })
  );
});
