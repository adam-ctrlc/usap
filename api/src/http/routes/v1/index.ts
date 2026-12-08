import { Router } from "express";
import { health } from "./health.js";
import { interests } from "./interests.js";
import { stats } from "./stats.js";

/** /api/v1: one router per resource. */
export const v1 = Router();
v1.use("/health", health);
v1.use("/stats", stats);
v1.use("/interests", interests);
