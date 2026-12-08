import type { RequestHandler } from "express";
import morgan from "morgan";
import { env } from "../../config.js";

/**
 * Dev: log every request. Production: log failures only, since logging every request
 * (health checks!) costs more than the request itself. Test: nothing.
 */
export function requestLogger(): RequestHandler | null {
  if (env.NODE_ENV === "development") return morgan("dev");
  if (env.NODE_ENV === "production") return morgan("combined", { skip: (_req, res) => res.statusCode < 400 });
  return null;
}
