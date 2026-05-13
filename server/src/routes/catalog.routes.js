import { Router } from "express";
import { feedItems, shelters } from "../data/store.js";

export const catalogRouter = Router();

catalogRouter.get("/feed-items", (_req, res) => {
  return res.json({ feedItems: feedItems.filter((item) => item.isActive !== false) });
});

catalogRouter.get("/shelters", (_req, res) => {
  return res.json({ shelters: shelters.filter((item) => item.isActive !== false) });
});
