import { z } from "zod";
import { chatConfig } from "../../config.js";
import { fail, type RegisterHandlers } from "./types.js";

const PresenceSchema = z.object({ away: z.boolean() });

/** chat:presence (tab hidden / visible) and chat:nudge ("still there?"). */
export const registerPresenceHandlers: RegisterHandlers = (socket, user, ctx) => {
  socket.on("chat:presence", (payload) => {
    const parsed = PresenceSchema.safeParse(payload);
    if (!parsed.success || user.status !== "chatting" || !user.roomId) return;
    socket.to(user.roomId).emit("chat:presence", parsed.data);
  });

  socket.on("chat:nudge", (ack) => {
    if (user.status !== "chatting" || !user.roomId) return fail(ack, "You're not in a chat");
    const now = Date.now();
    if (user.lastNudgeAt && now - user.lastNudgeAt < chatConfig.nudgeCooldownMs) {
      return fail(ack, "You just nudged them. Give them a moment.");
    }
    user.lastNudgeAt = now;
    socket.to(user.roomId).emit("chat:nudge");
    ctx.bots.get(user.id)?.onNudge();
    ack?.({ ok: true });
  });
};
