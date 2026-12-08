import { randomUUID } from "node:crypto";
import { env } from "../config.js";
import type { ChatContext } from "./context.js";
import { MockStranger } from "./mock-stranger.js";
import { endChat, joinChat } from "./session.js";
import { state } from "./state.js";

/** Dev only (MOCK_STRANGER=true): anyone who has waited MOCK_STRANGER_DELAY_MS gets a fake stranger. */
export function pairLonelyUsersWithBots(ctx: ChatContext) {
  const now = Date.now();
  for (const id of [...state.queue]) {
    const user = state.users.get(id);
    const socket = ctx.socketOf(id);
    if (!user || !socket || now - user.queuedAt < env.MOCK_STRANGER_DELAY_MS) continue;

    const bot: MockStranger = new MockStranger({
      typing: (on) => socket.emit("chat:typing", on),
      message: (text) => {
        const messageId = randomUUID();
        if (user.roomId) ctx.rooms.remember(user.roomId, messageId, bot.id);
        socket.emit("chat:message", { id: messageId, text, ts: Date.now() });
      },
      seen: (messageId) => {
        if (user.partnerId === bot.id) socket.emit("chat:seen", { messageId });
      },
      react: (messageId, reaction) => {
        if (user.partnerId === bot.id) socket.emit("chat:reaction", { messageId, reaction });
      },
      leave: () => {
        if (user.partnerId === bot.id) endChat(ctx, user, "stranger-left", "stranger-left");
      },
    }, user);

    state.dequeue(id);
    ctx.bots.set(id, bot);
    joinChat(ctx, user, randomUUID(), bot.id, { nickname: bot.nickname, animal: bot.animal }, user.interests.slice(0, 1));
    bot.start();
  }
}
