import { io, type Socket } from "socket.io-client";
import { API_URL } from "./config";
import type { ClientToServerEvents, ServerToClientEvents } from "./socket-events";

export type ChatSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

let socket: ChatSocket | null = null;

/** Anonymous random id for this browser. Lets the server keep blocks across reconnects. */
function getClientId() {
  const key = "usap-client-id";
  let id = localStorage.getItem(key);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(key, id);
  }
  return id;
}

/** Lazily-created singleton. Connect explicitly with socket.connect(). */
export function getSocket(): ChatSocket {
  if (!socket) {
    socket = io(API_URL, {
      autoConnect: false,
      transports: ["websocket"],
      reconnectionDelayMax: 4_000,
      auth: { clientId: getClientId() },
    });
  }
  return socket;
}
