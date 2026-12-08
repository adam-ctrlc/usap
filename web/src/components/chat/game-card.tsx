"use client";

import { Gamepad2Icon, RotateCcwIcon, XIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { Fragment, type ReactNode } from "react";
import { StrangerAvatar } from "@/components/chat/stranger-avatar";
import { Hint } from "@/components/kit";
import { useT } from "@/lib/i18n";
import type { GameKind, GameView } from "@/lib/socket-events";
import { cn } from "@/lib/utils";
import { useChatStore } from "@/stores/chat-store";

export const GAME_TITLES: Record<GameKind, string> = {
  "would-you-rather": "Would you rather",
  "tic-tac-toe": "Tic-tac-toe",
};

/** Renders a translated sentence, swapping {placeholders} for styled nodes. */
function rich(text: string, parts: Record<string, ReactNode>) {
  return text.split(/(\{\w+\})/).map((s, i) => {
    const k = /^\{(\w+)\}$/.exec(s)?.[1];
    return k && k in parts ? <Fragment key={i}>{parts[k]}</Fragment> : s;
  });
}

const card = "rounded-2xl border border-border/60 bg-card/80 p-3";
const pill =
  "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60";
const primaryPill = cn(pill, "bg-primary text-primary-foreground hover:bg-primary/90");
const mutedPill = cn(pill, "bg-muted hover:bg-muted/70");

function CloseButton() {
  const t = useT();
  const quitGame = useChatStore((s) => s.quitGame);
  return (
    <Hint label={t("Close game")} side="top">
      <button
        type="button"
        aria-label={t("Close game")}
        onClick={quitGame}
        className="grid size-7 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        <XIcon className="size-4" />
      </button>
    </Hint>
  );
}

function Invite({ game, name }: { game: GameView; name: string }) {
  const t = useT();
  const answerGame = useChatStore((s) => s.answerGame);
  const quitGame = useChatStore((s) => s.quitGame);
  return (
    <div className={cn(card, "flex items-center gap-3 py-2 pl-3.5", !game.invitedByMe && "border-primary/30")}>
      <Gamepad2Icon className="size-4 shrink-0 text-primary" />
      <p className="min-w-0 flex-1 text-xs">
        {game.invitedByMe ? (
          <span className="text-muted-foreground">
            {rich(t("Waiting for {name} to join {game}..."), {
              name: <span className="font-medium text-foreground">{name}</span>,
              game: <span className="font-medium text-foreground">{t(GAME_TITLES[game.kind])}</span>,
            })}
          </span>
        ) : (
          rich(t("{name} wants to play {game}."), {
            name: <span className="font-medium">{name}</span>,
            game: <span className="font-medium">{t(GAME_TITLES[game.kind])}</span>,
          })
        )}
      </p>
      {game.invitedByMe ? (
        <button type="button" onClick={quitGame} className={mutedPill}>
          {t("Cancel")}
        </button>
      ) : (
        <>
          <button type="button" onClick={() => answerGame(false)} className={mutedPill}>
            {t("No thanks")}
          </button>
          <button type="button" onClick={() => answerGame(true)} className={primaryPill}>
            {t("Play")}
          </button>
        </>
      )}
    </div>
  );
}

function WouldYouRather({ game, name }: { game: GameView; name: string }) {
  const t = useT();
  const playGame = useChatStore((s) => s.playGame);
  const gameAgain = useChatStore((s) => s.gameAgain);
  const me = useChatStore((s) => s.me);
  const stranger = useChatStore((s) => s.stranger);
  const over = game.status === "over";
  const options = [game.question?.a ?? "", game.question?.b ?? ""];

  const status = over
    ? game.myPick === game.theirPick
      ? t("You both picked the same!")
      : t("You picked differently.")
    : game.myPick !== undefined
      ? t("Waiting for {name}...", { name })
      : game.theirPick === "hidden"
        ? t("{name} has picked. Your turn!", { name })
        : t("Pick one. You'll see their answer after you both choose.");

  return (
    <div className={card}>
      <div className="mb-2 flex items-center gap-2 pl-0.5">
        <p className="flex-1 text-xs font-medium">{t("Would you rather...")}</p>
        {!!game.rounds && (
          <span className="text-[11px] text-muted-foreground tabular-nums">
            {t("Same pick {agreed} of {rounds}", { agreed: game.agreed ?? 0, rounds: game.rounds })}
          </span>
        )}
        <CloseButton />
      </div>
      <div className="grid grid-cols-2 gap-2">
        {options.map((text, i) => {
          const mine = game.myPick === i;
          const theirs = over && game.theirPick === i;
          return (
            <button
              key={i}
              type="button"
              disabled={game.myPick !== undefined}
              onClick={() => playGame(i)}
              aria-pressed={mine}
              className={cn(
                "relative flex min-h-16 flex-col items-start justify-between gap-2 rounded-xl border px-3 py-2.5 text-left text-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                mine ? "border-primary bg-primary/10" : "border-border/60 hover:border-primary/50 hover:bg-muted/50",
                game.myPick !== undefined && !mine && "opacity-70",
              )}
            >
              <span>{text}</span>
              {(mine || theirs) && (
                <span className="flex -space-x-1.5">
                  {mine && <StrangerAvatar animal={me?.animal} tone="me" className="size-5 ring-2 ring-card" />}
                  {theirs && <StrangerAvatar animal={stranger?.animal} className="size-5 ring-2 ring-card" />}
                </span>
              )}
            </button>
          );
        })}
      </div>
      <div className="mt-2 flex min-h-8 items-center gap-2 pl-0.5">
        <p role="status" className="flex-1 text-xs text-muted-foreground">
          {status}
        </p>
        {over && (
          <button type="button" onClick={gameAgain} className={primaryPill}>
            {t("Next question")}
          </button>
        )}
      </div>
    </div>
  );
}

function TicTacToe({ game, name }: { game: GameView; name: string }) {
  const t = useT();
  const playGame = useChatStore((s) => s.playGame);
  const gameAgain = useChatStore((s) => s.gameAgain);
  const mine = game.mySymbol ?? "X";
  const theirs = mine === "X" ? "O" : "X";
  const board = game.board ?? Array<null>(9).fill(null);
  const status =
    game.result === "won"
      ? t("You won!")
      : game.result === "lost"
        ? t("{name} won", { name })
        : game.result === "draw"
          ? t("It's a draw")
          : game.myTurn
            ? t("Your turn")
            : t("{name}'s turn...", { name });

  return (
    <div className={cn(card, "flex gap-4")}>
      <div className="grid shrink-0 grid-cols-3 gap-1.5" role="grid" aria-label={t("Tic-tac-toe board")}>
        {board.map((cell, i) => {
          const win = game.line?.includes(i);
          return (
            <button
              key={i}
              type="button"
              disabled={!game.myTurn || cell !== null}
              onClick={() => playGame(i)}
              aria-label={t("Row {row}, column {col}: {value}", {
                row: Math.floor(i / 3) + 1,
                col: (i % 3) + 1,
                value: cell === null ? t("empty") : cell === "me" ? mine : theirs,
              })}
              className={cn(
                "grid size-11 place-items-center rounded-lg border text-lg font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                win ? "border-primary bg-primary/15" : "border-border/60 bg-background/40",
                game.myTurn && cell === null && "hover:border-primary/50 hover:bg-muted/60",
                cell === "me" ? "text-primary" : "text-foreground",
              )}
            >
              {cell !== null && (
                <motion.span
                  initial={{ scale: 0.4, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: "spring", stiffness: 500, damping: 22 }}
                >
                  {cell === "me" ? mine : theirs}
                </motion.span>
              )}
            </button>
          );
        })}
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center gap-2">
          <p className="flex-1 text-xs font-medium">{t("Tic-tac-toe")}</p>
          <CloseButton />
        </div>
        <p className="text-xs text-muted-foreground">
          {rich(t("You're {symbol}"), { symbol: <span className="font-semibold text-primary">{mine}</span> })}
          {game.status === "playing" && game.myTurn && mine === "X" && board.every((c) => c === null)
            ? t(", you go first")
            : ""}
        </p>
        <p role="status" className={cn("mt-auto text-sm font-medium", game.result === "won" && "text-primary")}>
          {status}
        </p>
        {game.score && (
          <p className="text-[11px] text-muted-foreground tabular-nums">
            {t("You {me} · {name} {them}", { me: game.score.me, name, them: game.score.them })}
            {game.score.draws > 0 && t(" · Draws {count}", { count: game.score.draws })}
          </p>
        )}
        {game.status === "over" && (
          <button type="button" onClick={gameAgain} className={cn(primaryPill, "mt-2 self-start")}>
            <RotateCcwIcon className="size-3.5" /> {t("Rematch")}
          </button>
        )}
      </div>
    </div>
  );
}

/** The mini game, docked above the message box so you can keep chatting while you play. */
export function GameCard() {
  const t = useT();
  const game = useChatStore((s) => s.game);
  const name = useChatStore((s) => s.stranger?.nickname) ?? t("Stranger");
  const view = game ? (game.status === "invited" ? "invite" : game.kind) : null;
  return (
    <AnimatePresence initial={false} mode="popLayout">
      {game && (
        <motion.div
          key={`${game.id}-${view}`}
          initial={{ opacity: 0, y: 8, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 8, scale: 0.98 }}
          transition={{ duration: 0.2 }}
        >
          {game.status === "invited" ? (
            <Invite game={game} name={name} />
          ) : game.kind === "would-you-rather" ? (
            <WouldYouRather game={game} name={name} />
          ) : (
            <TicTacToe game={game} name={name} />
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
