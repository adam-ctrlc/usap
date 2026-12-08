import { z } from "zod";
import { GAMES } from "../../types.js";
import type { ChatContext } from "../context.js";
import { Games } from "../games/games.js";
import type { User } from "../state.js";
import { fail, type RegisterHandlers } from "./types.js";

const InviteSchema = z.object({ kind: z.enum(GAMES) });
const AnswerSchema = z.object({ accept: z.boolean() });
const PlaySchema = z.object({ move: z.number().int().min(0).max(8) });
const INVITE_COOLDOWN_MS = 3_000;

/** Send the current game to both people in `user`'s chat. `note` goes to the partner only. */
function sendGame(ctx: ChatContext, user: User, note?: "declined" | "closed") {
  const roomId = user.roomId;
  if (!roomId) return;
  const game = ctx.games.get(roomId);
  for (const id of [user.id, user.partnerId]) {
    if (!id) continue;
    ctx.socketOf(id)?.emit("game:state", {
      game: game ? ctx.games.viewFor(game, id) : null,
      note: id === user.id ? undefined : note,
    });
  }
  botTurn(ctx, user);
}

/** Dev mock stranger: accepts invites and plays its turns after a short "thinking" pause. */
function botTurn(ctx: ChatContext, user: User) {
  const bot = ctx.bots.get(user.id);
  const roomId = user.roomId;
  const game = roomId ? ctx.games.get(roomId) : undefined;
  if (!bot || !roomId || !game) return;
  const same = () => user.roomId === roomId && ctx.games.get(roomId)?.id === game.id;
  const side = game.players.indexOf(bot.id);
  const later = (ms: number, act: () => void) =>
    setTimeout(() => {
      if (!same()) return;
      act();
      sendGame(ctx, user);
    }, ms);

  if (game.status === "invited" && side === 1) {
    later(900, () => ctx.games.answer(roomId, bot.id, true));
  } else if (game.status === "playing") {
    const waiting = game.kind === "would-you-rather" ? game.picks[side as 0 | 1] === undefined : game.turn === side;
    if (!waiting) return;
    later(game.kind === "would-you-rather" ? 1200 + Math.random() * 1200 : 600 + Math.random() * 600, () => {
      const move = Games.botMove(game, bot.id);
      if (move !== null) ctx.games.play(roomId, bot.id, move);
    });
  }
}

/** game:invite / game:answer / game:play / game:again / game:quit. The rules live in games/games.ts. */
export const registerGameHandlers: RegisterHandlers = (socket, user, ctx) => {
  const roomOf = () => (user.status === "chatting" && user.roomId && user.partnerId ? user.roomId : null);

  socket.on("game:invite", (payload, ack) => {
    const roomId = roomOf();
    const parsed = InviteSchema.safeParse(payload);
    if (!roomId || !parsed.success) return fail(ack, "You can only start a game during a chat");
    const now = Date.now();
    if (user.lastGameInviteAt && now - user.lastGameInviteAt < INVITE_COOLDOWN_MS) return fail(ack, "One moment");
    const result = ctx.games.invite(roomId, user.id, user.partnerId!, parsed.data.kind);
    if (typeof result === "string") return fail(ack, result);
    user.lastGameInviteAt = now;
    ack?.({ ok: true });
    sendGame(ctx, user);
  });

  socket.on("game:answer", (payload) => {
    const roomId = roomOf();
    const parsed = AnswerSchema.safeParse(payload);
    if (!roomId || !parsed.success) return;
    const before = ctx.games.get(roomId);
    if (!before || before.status !== "invited" || before.players[1] !== user.id) return;
    ctx.games.answer(roomId, user.id, parsed.data.accept);
    sendGame(ctx, user, parsed.data.accept ? undefined : "declined");
  });

  socket.on("game:play", (payload, ack) => {
    const roomId = roomOf();
    const parsed = PlaySchema.safeParse(payload);
    if (!roomId || !parsed.success) return fail(ack, "Invalid move");
    const error = ctx.games.play(roomId, user.id, parsed.data.move);
    if (error) return fail(ack, error);
    ack?.({ ok: true });
    sendGame(ctx, user);
  });

  socket.on("game:again", () => {
    const roomId = roomOf();
    if (roomId && ctx.games.again(roomId, user.id)) sendGame(ctx, user);
  });

  socket.on("game:quit", () => {
    const roomId = roomOf();
    if (roomId && ctx.games.quit(roomId, user.id)) sendGame(ctx, user, "closed");
  });
};
