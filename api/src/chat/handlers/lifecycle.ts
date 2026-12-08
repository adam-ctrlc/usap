import { endChat } from "../session.js";
import { state } from "../state.js";
import type { RegisterHandlers } from "./types.js";

/** chat:leave / disconnect */
export const registerLifecycleHandlers: RegisterHandlers = (socket, user, ctx) => {
  socket.on("chat:leave", () => {
    if (user.status === "chatting") return endChat(ctx, user, "stranger-left", "you-left");
    state.dequeue(user.id);
    user.status = "idle";
  });

  socket.on("disconnect", (reason) => {
    // "client namespace disconnect" = the app called socket.disconnect() on purpose
    // (e.g. navigating away from /chat). Anything else is a dropped connection or closed tab.
    const deliberate = reason === "client namespace disconnect";
    if (user.status === "chatting") endChat(ctx, user, deliberate ? "stranger-left" : "stranger-disconnected", null);
    state.remove(user.id);
  });
};
