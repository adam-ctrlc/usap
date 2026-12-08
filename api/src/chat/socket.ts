import type { Server as HttpServer } from "node:http";
import { Server } from "socket.io";
import { chatConfig, env } from "../config.js";
import type { ChatContext, ChatSocket, IO } from "./context.js";
import { registerHandlers } from "./handlers/index.js";
import { randomIdentity } from "./identity.js";
import { runMatchmaker } from "./matching.js";
import { Games } from "./games/games.js";
import { RoomMessages } from "./rooms.js";
import { ClientIdSchema } from "./schemas.js";
import { state } from "./state.js";

/** Creates the socket.io server, the matchmaker timer, and wires every connection to the handlers. */
export function createSocketServer(httpServer: HttpServer): IO {
  const io: IO = new Server(httpServer, {
    cors: { origin: env.corsOrigins, credentials: true },
    serveClient: false, // the web app bundles socket.io-client itself
    transports: ["websocket"], // the client only uses websockets; skip the long-polling machinery
    perMessageDeflate: false, // messages are tiny; compression costs more CPU than it saves
    maxHttpBufferSize: 64 * 1024, // largest valid packet is a ~1000-char message; reject anything huge
  });

  const ctx: ChatContext = {
    io,
    socketOf: (id) => io.sockets.sockets.get(id) as ChatSocket | undefined,
    rooms: new RoomMessages(),
    bots: new Map(),
    games: new Games(),
  };

  // Joins trigger matching immediately; the timer handles people whose interest timeout just ran out.
  const tick = setInterval(() => runMatchmaker(ctx), chatConfig.matchTickMs);
  io.engine.on("close", () => clearInterval(tick));

  io.on("connection", (socket: ChatSocket) => {
    const clientId = ClientIdSchema.safeParse(socket.handshake.auth?.clientId);
    const user = state.add(socket.id, randomIdentity().nickname, clientId.success ? clientId.data : socket.id);
    registerHandlers(socket, user, ctx);
  });

  return io;
}
