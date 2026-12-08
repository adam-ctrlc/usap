import { ReactSchema, SeenSchema, UnsendSchema } from "../schemas.js";
import { fail, type RegisterHandlers } from "./types.js";

/** chat:react / chat:unsend / chat:seen */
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
};
