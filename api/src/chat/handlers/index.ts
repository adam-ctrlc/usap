import { registerLifecycleHandlers } from "./lifecycle.js";
import { registerMessageActionHandlers } from "./message-actions.js";
import { registerMessageHandlers } from "./messages.js";
import { registerGameHandlers } from "./games.js";
import { registerModerationHandlers } from "./moderation.js";
import { registerPresenceHandlers } from "./presence.js";
import { registerQueueHandlers } from "./queue.js";
import type { RegisterHandlers } from "./types.js";

/** All socket event handlers, grouped by feature. Add a new feature = add a module here. */
const modules: RegisterHandlers[] = [
  registerQueueHandlers,
  registerMessageHandlers,
  registerMessageActionHandlers,
  registerModerationHandlers,
  registerPresenceHandlers,
  registerGameHandlers,
  registerLifecycleHandlers,
];

export const registerHandlers: RegisterHandlers = (socket, user, ctx) => {
  for (const register of modules) register(socket, user, ctx);
};
