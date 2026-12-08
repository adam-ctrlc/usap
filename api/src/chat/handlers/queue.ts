import { randomIdentity } from "../identity.js";
import { runMatchmaker } from "../matching.js";
import { JoinSchema } from "../schemas.js";
import { endChat } from "../session.js";
import { state } from "../state.js";
import { fail, type RegisterHandlers } from "./types.js";

/** queue:join / queue:leave */
export const registerQueueHandlers: RegisterHandlers = (socket, user, ctx) => {
  socket.on("queue:join", (payload, ack) => {
    const parsed = JoinSchema.safeParse(payload ?? {});
    if (!parsed.success) return fail(ack, "Invalid join request");

    if (user.status === "chatting") endChat(ctx, user, "stranger-left", null);
    // A fresh anonymous identity for every new search, e.g. "Curious Otter".
    const identity = randomIdentity();
    user.nickname = parsed.data.nickname || identity.nickname;
    user.animal = identity.animal;
    user.interests = [...new Set(parsed.data.interests ?? [])];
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
