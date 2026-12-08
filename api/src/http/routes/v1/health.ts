import { Router } from "express";

export const health = Router().get("/", (_req, res) => {
  res.json({ status: "ok", uptime: process.uptime(), timestamp: Date.now() });
});
