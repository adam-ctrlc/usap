import { ReactSchema, UnsendSchema } from "../schemas.js";
import { fail, type RegisterHandlers } from "./types.js";

/** chat:react / chat:unsend */
export const registerMessageActionHandlers: RegisterHandlers = (socket, user, ctx) => {
  socket.on("chat:react", (payload) => {
    const parsed = ReactSchema.safeParse(payload);
    const roomId = user.roomId;
    if (!parsed.success || user.status !== "chatting" || !roomId) return;
    if (!ctx.rooms.has(roomId, parsed.data.messageId)) return;
    socket.to(roomId).emit("chat:reaction", parsed.data);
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
