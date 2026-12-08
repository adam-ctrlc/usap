import { randomUUID } from "node:crypto";
import type { ChatMessage } from "../../types.js";
import { takeMessageSlot } from "../rate-limit.js";
import { MessageSchema } from "../schemas.js";
import { spamCheck } from "../spam.js";
import { maskBlockedWords } from "../word-filter.js";
import { fail, type RegisterHandlers } from "./types.js";

/** chat:message / chat:typing */
export const registerMessageHandlers: RegisterHandlers = (socket, user, ctx) => {
  socket.on("chat:message", (payload, ack) => {
    const roomId = user.roomId;
    if (user.status !== "chatting" || !roomId) return fail(ack, "You're not in a chat");
    const parsed = MessageSchema.safeParse(payload);
    if (!parsed.success) return fail(ack, "Message is empty or too long");
    const now = Date.now();
    if (!takeMessageSlot(user, now)) return fail(ack, "Slow down a little");

    const { text, replyTo } = parsed.data;
    const spam = spamCheck(user, text, now);
    if (spam) return fail(ack, spam);
    // Offensive words are masked for both sides: the sender sees the masked text in the ack.
    const message: ChatMessage = { id: randomUUID(), text: maskBlockedWords(text), ts: now };
    if (replyTo && ctx.rooms.has(roomId, replyTo)) message.replyTo = replyTo;

    ctx.rooms.remember(roomId, message.id, user.id);
    // The client clears the stranger's typing indicator when a message arrives, so no extra typing packet.
    socket.to(roomId).emit("chat:message", message);
    ack?.({ ok: true, data: message });
    ctx.bots.get(user.id)?.onMessage(message.text, message.id);
  });

  socket.on("chat:typing", (typing) => {
    if (user.status === "chatting" && user.roomId) socket.to(user.roomId).emit("chat:typing", Boolean(typing));
  });
};
