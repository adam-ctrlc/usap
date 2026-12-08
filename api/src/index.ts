import { createServer } from "node:http";
import { createApp } from "./app.js";
import { createSocketServer } from "./chat/socket.js";
import { env } from "./config.js";

const app = createApp();
const httpServer = createServer(app);
const io = createSocketServer(httpServer);

httpServer.listen(env.PORT, () => {
  console.log(`API ready on http://localhost:${env.PORT}/api/v1  (CORS: ${env.corsOrigins.join(", ")})`);
  if (env.mockStranger) {
    console.log(`Mock stranger ON: lonely users get a bot after ${env.MOCK_STRANGER_DELAY_MS}ms (MOCK_STRANGER=false to disable)`);
  }
});

const shutdown = () => {
  io.close();
  httpServer.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 5_000).unref();
};
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
