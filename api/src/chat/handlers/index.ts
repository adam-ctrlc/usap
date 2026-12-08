import { registerLifecycleHandlers } from "./lifecycle.js";
import { registerMessageActionHandlers } from "./message-actions.js";
import { registerMessageHandlers } from "./messages.js";
import { registerModerationHandlers } from "./moderation.js";
import { registerQueueHandlers } from "./queue.js";
import type { RegisterHandlers } from "./types.js";

/** All socket event handlers, grouped by feature. Add a new feature = add a module here. */
const modules: RegisterHandlers[] = [
  registerQueueHandlers,
  registerMessageHandlers,
  registerMessageActionHandlers,
  registerModerationHandlers,
  registerLifecycleHandlers,
];

export const registerHandlers: RegisterHandlers = (socket, user, ctx) => {
  for (const register of modules) register(socket, user, ctx);
};
