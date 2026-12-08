import { ReportSchema } from "../schemas.js";
import { endChat } from "../session.js";
import { state } from "../state.js";
import { fail, type RegisterHandlers } from "./types.js";

/** chat:report: ends the chat and blocks the pair from being matched again. */
export const registerModerationHandlers: RegisterHandlers = (socket, user, ctx) => {
  socket.on("chat:report", (payload, ack) => {
    const parsed = ReportSchema.safeParse(payload);
    if (!parsed.success) return fail(ack, "Pick a reason");
    if (user.status !== "chatting" || !user.partnerId) return fail(ack, "You're not in a chat");

    const partner = state.users.get(user.partnerId);
    if (partner) {
      const { reason } = parsed.data;
      state.block(user.clientId, partner.clientId);
      state.addReport({ reason, reporter: user.clientId, reported: partner.clientId });
      console.warn(`[report] ${reason}: ${user.clientId} reported ${partner.clientId}`);
    }
    endChat(ctx, user, "stranger-left", "reported");
    ack?.({ ok: true });
  });
};
