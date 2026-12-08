import { randomUUID } from "node:crypto";
import type { EndReason } from "../types.js";
import type { ChatContext } from "./context.js";
import { makeDistinct } from "./identity.js";
import { state, type User } from "./state.js";

type Identity = { nickname: string; animal: string };

/** Mark `user` as chatting in `roomId` and tell them who they're talking to. */
export function joinChat(
  ctx: ChatContext,
  user: User,
  roomId: string,
  partnerId: string,
  stranger: Identity,
  commonInterests: string[],
  sharedLanguage?: string,
  sharedTopic?: string,
) {
  user.status = "chatting";
  user.roomId = roomId;
  user.partnerId = partnerId;
  const socket = ctx.socketOf(user.id);
  socket?.join(roomId);
  socket?.emit("chat:matched", {
    roomId,
    stranger,
    you: { nickname: user.nickname, animal: user.animal },
    commonInterests,
    sharedLanguage,
    sharedTopic,
  });
}

/** Put two real users in a new chat room. */
export function startChat(ctx: ChatContext, a: User, b: User, commonInterests: string[], sharedTopic?: string) {
  const roomId = randomUUID();
  makeDistinct(a, b);
  const language = a.language && a.language === b.language ? a.language : undefined;
  joinChat(ctx, a, roomId, b.id, { nickname: b.nickname, animal: b.animal }, commonInterests, language, sharedTopic);
  joinChat(ctx, b, roomId, a.id, { nickname: a.nickname, animal: a.animal }, commonInterests, language, sharedTopic);
}

/** End `user`'s chat. Each side gets its own reason; null = don't notify that side. */
export function endChat(ctx: ChatContext, user: User, reasonForPartner: EndReason, reasonForSelf: EndReason | null) {
  ctx.bots.get(user.id)?.stop();
  ctx.bots.delete(user.id);
  const roomId = user.roomId;
  if (roomId) {
    ctx.rooms.clear(roomId);
    ctx.games.clear(roomId);
  }
  const partner = user.partnerId ? state.users.get(user.partnerId) : undefined;
  const now = Date.now();

  for (const [u, reason] of [
    [user, reasonForSelf],
    [partner, reasonForPartner],
  ] as const) {
    if (!u) continue;
    const socket = ctx.socketOf(u.id);
    if (roomId) socket?.leave(roomId);
    if (reason) socket?.emit("chat:ended", { reason });
    u.lastPartnerId = u.partnerId;
    u.lastPartnerAt = now;
    u.lastPartnerClientId = (u === user ? partner : user)?.clientId;
    u.status = "idle";
    u.partnerId = undefined;
    u.roomId = undefined;
  }
}
