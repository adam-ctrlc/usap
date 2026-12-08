import { takeMessageSlot } from "../rate-limit.js";
import { EditSchema, ReactSchema, SeenSchema, UnsendSchema } from "../schemas.js";
import { spamCheck } from "../spam.js";
import { maskBlockedWords } from "../word-filter.js";
import { fail, type RegisterHandlers } from "./types.js";

/** chat:react / chat:unsend / chat:edit / chat:seen */
export const registerMessageActionHandlers: RegisterHandlers = (socket, user, ctx) => {
  socket.on("chat:react", (payload) => {
    const parsed = ReactSchema.safeParse(payload);
    const roomId = user.roomId;
    if (!parsed.success || user.status !== "chatting" || !roomId) return;
    if (!ctx.rooms.has(roomId, parsed.data.messageId)) return;
    socket.to(roomId).emit("chat:reaction", parsed.data);
  });

  // Read receipts: only for messages the partner sent in this chat.
  socket.on("chat:seen", (payload) => {
    const parsed = SeenSchema.safeParse(payload);
    const roomId = user.roomId;
    if (!parsed.success || user.status !== "chatting" || !roomId) return;
    if (ctx.rooms.senderOf(roomId, parsed.data.messageId) !== user.partnerId) return;
    socket.to(roomId).emit("chat:seen", parsed.data);
  });

  socket.on("chat:unsend", (payload, ack) => {
    const parsed = UnsendSchema.safeParse(payload);
    const roomId = user.roomId;
    if (!parsed.success || user.status !== "chatting" || !roomId) return fail(ack, "Can't unsend now");
    if (ctx.rooms.senderOf(roomId, parsed.data.messageId) !== user.id) {
      return fail(ack, "You can only unsend your own messages");
    }
    socket.to(roomId).emit("chat:unsent", parsed.data);
    ack?.({ ok: true });
  });

  // Same checks as a new message: rate limit, spam, word filter.
  socket.on("chat:edit", (payload, ack) => {
    const parsed = EditSchema.safeParse(payload);
    const roomId = user.roomId;
    if (user.status !== "chatting" || !roomId) return fail(ack, "Can't edit now");
    if (!parsed.success) return fail(ack, "Message is empty or too long");
    if (ctx.rooms.senderOf(roomId, parsed.data.messageId) !== user.id) {
      return fail(ack, "You can only edit your own messages");
    }
    const now = Date.now();
    if (!takeMessageSlot(user, now)) return fail(ack, "Slow down a little");
    const spam = spamCheck(user, parsed.data.text, now);
    if (spam) return fail(ack, spam);
    const text = maskBlockedWords(parsed.data.text);
    socket.to(roomId).emit("chat:edited", { messageId: parsed.data.messageId, text });
    ack?.({ ok: true, data: { text } });
  });
};
