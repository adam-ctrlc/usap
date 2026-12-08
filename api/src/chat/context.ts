import type { Server, Socket } from "socket.io";
import type { ClientToServerEvents, ServerToClientEvents, SocketData } from "../types.js";
import type { MockStranger } from "./mock-stranger.js";
import type { Games } from "./games/games.js";
import type { RoomMessages } from "./rooms.js";

export type IO = Server<ClientToServerEvents, ServerToClientEvents, Record<string, never>, SocketData>;
export type ChatSocket = Socket<ClientToServerEvents, ServerToClientEvents, Record<string, never>, SocketData>;

/** Shared things every chat module needs. Created once per socket server (see socket.ts). */
export interface ChatContext {
  io: IO;
  socketOf: (id: string) => ChatSocket | undefined;
  /** Which message ids belong to which chat, and who sent them. */
  rooms: RoomMessages;
  /** Dev-only fake strangers, keyed by the human they're talking to. */
  bots: Map<string, MockStranger>;
  /** The mini game running in each chat room, if any. */
  games: Games;
}
