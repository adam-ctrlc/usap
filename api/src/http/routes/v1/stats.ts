import { Router } from "express";
import { state } from "../../../chat/state.js";

export const stats = Router().get("/", (_req, res) => {
  res.json(state.stats());
});
