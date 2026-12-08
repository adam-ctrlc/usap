import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env } from "./config.js";
import { errorHandler, notFound } from "./http/middleware/errors.js";
import { requestLogger } from "./http/middleware/request-logger.js";
import { v1 } from "./http/routes/v1/index.js";

export function createApp() {
  const app = express();

  app.disable("x-powered-by");
  app.set("etag", false); // responses are small, live JSON: hashing them for ETags is wasted work
  app.use(helmet());
  app.use(cors({ origin: env.corsOrigins, credentials: true }));
  app.use(express.json({ limit: "100kb" }));
  const logger = requestLogger();
  if (logger) app.use(logger);

  app.use("/api/v1", v1);
  app.use(notFound);
  app.use(errorHandler);

  return app;
}
