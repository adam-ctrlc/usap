import { RateSchema, ReportSchema } from "../schemas.js";
import { endChat } from "../session.js";
import { state } from "../state.js";
import { fail, type RegisterHandlers } from "./types.js";

/** chat:report (ends the chat, blocks the pair) and chat:rate (thumbs up/down after a chat). */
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

  socket.on("chat:rate", (payload, ack) => {
    const parsed = RateSchema.safeParse(payload);
    if (!parsed.success) return fail(ack, "Invalid rating");
    if (user.status === "chatting") return fail(ack, "You can rate a chat after it ends");
    const rated = user.lastPartnerClientId;
    // No partner on record (e.g. the dev mock stranger) or already rated: accept quietly.
    if (rated && user.ratedPartnerClientId !== rated) {
      state.rate(rated, user.clientId, parsed.data.good);
      user.ratedPartnerClientId = rated;
    }
    ack?.({ ok: true });
  });
};
