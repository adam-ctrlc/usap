import { randomIdentity } from "../identity.js";
import { runMatchmaker } from "../matching.js";
import { JoinSchema } from "../schemas.js";
import { endChat } from "../session.js";
import { state } from "../state.js";
import { canonicalInterest, topicsOf } from "../interests.js";
import { hasBlockedWord } from "../word-filter.js";
import { fail, type RegisterHandlers } from "./types.js";

/** queue:join / queue:leave */
export const registerQueueHandlers: RegisterHandlers = (socket, user, ctx) => {
  socket.on("queue:join", (payload, ack) => {
    const parsed = JoinSchema.safeParse(payload ?? {});
    if (!parsed.success) return fail(ack, "Invalid join request");

    if (user.status === "chatting") endChat(ctx, user, "stranger-left", null);
    // A fresh anonymous identity for every new search, e.g. "Curious Otter".
    const identity = randomIdentity();
    const { nickname, interests, language, region } = parsed.data;
    user.nickname = nickname && !hasBlockedWord(nickname) ? nickname : identity.nickname;
    user.animal = identity.animal;
    user.interests = [...new Set((interests ?? []).filter((i) => !hasBlockedWord(i)).map(canonicalInterest))];
    user.topics = [...new Set(user.interests.flatMap(topicsOf))];
    user.language = language;
    user.region = region;
    state.enqueue(user);

    socket.emit("queue:searching");
    ack?.({ ok: true });
    runMatchmaker(ctx);
  });

  socket.on("queue:leave", () => {
    state.dequeue(user.id);
    if (user.status === "searching") user.status = "idle";
  });
};
