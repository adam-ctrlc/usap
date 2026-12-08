import type { Ack } from "../../types.js";
import type { ChatContext, ChatSocket } from "../context.js";
import type { User } from "../state.js";

/** Every handler module registers its events for one connected socket. */
export type RegisterHandlers = (socket: ChatSocket, user: User, ctx: ChatContext) => void;

/** Reply with an error through an optional ack callback. */
export const fail = (ack: Ack<never> | Ack | undefined, error: string) => ack?.({ ok: false, error });
