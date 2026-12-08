import { Router } from "express";
import { state } from "../../../chat/state.js";

export const interests = Router().get("/trending", (_req, res) => {
  res.json({ interests: state.trendingInterests() });
});
