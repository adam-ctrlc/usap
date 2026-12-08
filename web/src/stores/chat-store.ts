import { toast } from "sonner";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { detectRegion, resolveLanguage } from "@/lib/locale";
import { notify } from "@/lib/notify";
import { MAX_INTERESTS, normalizeInterest } from "@/lib/saved-prefs";
import { getSocket } from "@/lib/socket";
import type { EndReason, GameKind, GameView, MatchPayload, Reaction, ReportReason } from "@/lib/socket-events";
import { translate } from "@/lib/i18n";
import { sounds } from "@/lib/sounds";
import { languageLabel } from "@/lib/locale";
import { myLanguage, translatableLanguage, translateText } from "@/lib/translate";

export type Translation =
  | { status: "loading"; progress?: number }
  | { status: "done"; text: string; from: string; showing: boolean };

export type ChatStatus = "idle" | "connecting" | "searching" | "chatting" | "ended";

/** Bump when the community rules change, so everyone sees and accepts them again. */
export const RULES_VERSION = 1;
export type LocalEndReason = EndReason | "connection-lost";

export interface UiMessage {
  id: string;
  from: "me" | "stranger";
  text: string;
  ts: number;
  /** Client clock when this message was added locally (used to animate only brand-new messages). */
  receivedAt: number;
  status: "sending" | "sent" | "failed";
  /** Who reacted with what. */
  reactions: { me?: Reaction; stranger?: Reaction };
  /** Id of the message this one replies to. */
  replyTo?: string;
  /** Unsent for everyone: the text is wiped and a placeholder is shown. */
  unsent?: boolean;
  /** The text was changed after sending. */
  edited?: boolean;
  /** When the current text was written (set on edit). */
  editedAt?: number;
  /** Earlier versions, oldest first. Kept only on this device; wiped if the message is unsent. */
  history?: { text: string; at: number }[];
}

interface ChatState {
  // persisted preferences
  nickname: string;
  interests: string[];
  muted: boolean;
  /** Version of the rules the user accepted (0 = never). */
  rulesAccepted: number;
  /** Notify when matched / messaged while the tab is in the background. */
  notify: boolean;
  /** "" = browser language, "any" = no preference, else a language code. */
  language: string;
  /** Prefer people in the same rough area (continent, from the time zone). */
  preferNearby: boolean;
  /** Persisted prefs have been loaded from localStorage. */
  hydrated: boolean;

  // live session
  status: ChatStatus;
  connected: boolean;
  connectError: boolean;
  stranger: MatchPayload["stranger"] | null;
  /** How the stranger sees you in this chat. */
  me: MatchPayload["you"] | null;
  commonInterests: string[];
  sharedLanguage: string | null;
  /** Related topic when there's no exact shared interest, e.g. "gaming". */
  sharedTopic: string | null;
  messages: UiMessage[];
  /** Your latest message the stranger has seen. */
  seenId: string | null;
  /** Text to drop into the composer (e.g. an icebreaker). The composer consumes and clears it. */
  pendingDraft: string | null;
  /** Stranger messages in another language that can be translated: message id -> language code. */
  translatable: Record<string, string>;
  /** On-device translations: message id -> state. */
  translations: Record<string, Translation>;
  /** Message the composer is replying to. */
  replyingTo: string | null;
  /** Your message being edited in the composer. */
  editingId: string | null;
  /** The mini game in this chat, if any. */
  game: GameView | null;
  strangerTyping: boolean;
  /** The stranger's chat tab is in the background. */
  strangerAway: boolean;
  /** When the stranger last nudged you ("still there?"); null once handled. */
  nudgedAt: number | null;
  endReason: LocalEndReason | null;
  matchedAt: number | null;

  setNickname: (nickname: string) => void;
  toggleMuted: () => void;
  acceptRules: () => void;
  setNotify: (on: boolean) => void;
  setLanguage: (language: string) => void;
  setPreferNearby: (on: boolean) => void;
  suggestDraft: (text: string) => void;
  /** Tell the stranger you've seen their message. */
  markSeen: (messageId: string) => void;
  /** Translate a stranger's message on this device, or show the translation again. */
  translateMessage: (messageId: string) => Promise<void>;
  /** Switch back from the translation to the original text. */
  showOriginal: (messageId: string) => void;
  react: (messageId: string, reaction: Reaction | null) => void;
  setEditingId: (id: string | null) => void;
  inviteGame: (kind: GameKind) => void;
  answerGame: (accept: boolean) => void;
  playGame: (move: number) => void;
  gameAgain: () => void;
  quitGame: () => void;
  _onGame: (payload: { game: GameView | null; note?: "declined" | "closed" }) => void;
  /** Save a new text for one of your messages. */
  editMessage: (messageId: string, text: string) => void;
  setReplyingTo: (messageId: string | null) => void;
  /** Unsend your own message for everyone. */
  unsend: (messageId: string) => void;
  /** Hide a message only on your side. */
  removeForMe: (messageId: string) => void;
  report: (reason: ReportReason) => Promise<{ ok: boolean; error?: string }>;
  /** Thumbs up/down for the chat that just ended. */
  rateChat: (good: boolean) => void;
  /** The ended chat has been rated. */
  rated: boolean;
  addInterest: (interest: string) => void;
  removeInterest: (interest: string) => void;

  startSearch: () => void;
  cancelSearch: () => void;
  leaveChat: () => void;
  sendMessage: (text: string) => void;
  setTyping: (typing: boolean) => void;
  /** Tell the stranger whether your tab is in the background. */
  reportPresence: (away: boolean) => void;
  /** Ask the stranger if they're still there. Resolves false if it wasn't sent. */
  nudge: () => Promise<boolean>;
  dismissNudge: () => void;

  // socket -> store
  _onConnect: () => void;
  _onDisconnect: () => void;
  _onSearching: () => void;
  _onMatched: (payload: MatchPayload) => void;
  _onMessage: (msg: { id: string; text: string; ts: number; replyTo?: string }) => void;
  _onTyping: (typing: boolean) => void;
  _onPresence: (payload: { away: boolean }) => void;
  _onNudge: () => void;
  _onReaction: (payload: { messageId: string; reaction: Reaction | null }) => void;
  _onUnsent: (payload: { messageId: string }) => void;
  _onEdited: (payload: { messageId: string; text: string }) => void;
  _onSeen: (payload: { messageId: string }) => void;
  _onEnded: (reason: LocalEndReason) => void;
}

const normalize = normalizeInterest;

/** Apply an edit, keeping the previous text in the message's history. */
function withEdit(m: UiMessage, text: string): UiMessage {
  const history = [...(m.history ?? []), { text: m.text, at: m.editedAt ?? m.ts }];
  return { ...m, text, edited: true, editedAt: Date.now(), history };
}

/** Last "seen" receipt sent, so the same one isn't sent twice. */
let lastSeenSent: string | null = null;

function joinQueue(s: Pick<ChatState, "nickname" | "interests" | "language" | "preferNearby">) {
  getSocket().emit(
    "queue:join",
    {
      nickname: s.nickname || undefined,
      interests: s.interests,
      language: resolveLanguage(s.language),
      region: s.preferNearby ? detectRegion() : undefined,
    },
    (res) => {
      if (!res.ok) toast.error(translate(res.error));
    },
  );
}

export const useChatStore = create<ChatState>()(
  persist(
    (set, get) => ({
      nickname: "",
      interests: [],
      muted: false,
      rulesAccepted: 0,
      notify: false,
      language: "",
      preferNearby: true,
      hydrated: false,

      status: "idle",
      connected: false,
      connectError: false,
      stranger: null,
      me: null,
      commonInterests: [],
      sharedLanguage: null,
      sharedTopic: null,
      messages: [],
      seenId: null,
      pendingDraft: null,
      translatable: {},
      translations: {},
      replyingTo: null,
      editingId: null,
      strangerTyping: false,
      strangerAway: false,
      nudgedAt: null,
      game: null,
      endReason: null,
      matchedAt: null,

      setNickname: (nickname) => set({ nickname: nickname.slice(0, 20) }),
      toggleMuted: () => set({ muted: !get().muted }),
      acceptRules: () => {
        set({ rulesAccepted: RULES_VERSION });
        get().startSearch();
      },
      setNotify: (notify) => set({ notify }),
      setLanguage: (language) => set({ language }),
      setPreferNearby: (preferNearby) => set({ preferNearby }),
      suggestDraft: (pendingDraft) => set({ pendingDraft }),
      translateMessage: async (messageId) => {
        const message = get().messages.find((m) => m.id === messageId);
        const current = get().translations[messageId];
        if (!message || message.from !== "stranger" || current?.status === "loading") return;
        const setT = (t: Translation | undefined) =>
          set((s) => {
            const translations = { ...s.translations };
            if (t) translations[messageId] = t;
            else delete translations[messageId];
            return { translations };
          });
        if (current?.status === "done") {
          setT({ ...current, showing: true });
          return;
        }

        setT({ status: "loading" });
        const res = await translateText(message.text, get().translatable[messageId], (progress) =>
          setT({ status: "loading", progress }),
        );
        if (!get().messages.some((m) => m.id === messageId)) return; // a new chat started meanwhile
        if (res.ok) {
          setT({ status: "done", text: res.text, from: res.from, showing: true });
          return;
        }
        setT(undefined);
        if (res.reason === "same-language") toast.info(translate("This message is already in {language}.", { language: languageLabel(myLanguage()) }));
        else if (res.reason === "unknown-language") toast.error(translate("Couldn't tell which language this is."));
        else if (res.reason === "unsupported") toast.error(translate("Your browser can't translate this language."));
        else toast.error(translate("Couldn't translate this message."));
      },
      showOriginal: (messageId) =>
        set((s) => {
          const t = s.translations[messageId];
          if (t?.status !== "done") return {};
          return { translations: { ...s.translations, [messageId]: { ...t, showing: false } } };
        }),
      markSeen: (messageId) => {
        if (get().status !== "chatting" || lastSeenSent === messageId) return;
        lastSeenSent = messageId;
        getSocket().emit("chat:seen", { messageId });
      },

      react: (messageId, reaction) => {
        if (get().status !== "chatting") return;
        set((s) => ({
          messages: s.messages.map((m) =>
            m.id === messageId ? { ...m, reactions: { ...m.reactions, me: reaction ?? undefined } } : m,
          ),
        }));
        getSocket().emit("chat:react", { messageId, reaction });
      },

      setReplyingTo: (replyingTo) => set({ replyingTo, editingId: null }),
      setEditingId: (editingId) => set({ editingId, replyingTo: null }),

      inviteGame: (kind) => {
        if (get().status !== "chatting") return;
        getSocket().emit("game:invite", { kind }, (res) => {
          if (!res.ok) toast.error(translate(res.error));
        });
      },
      answerGame: (accept) => getSocket().emit("game:answer", { accept }),
      playGame: (move) =>
        getSocket().emit("game:play", { move }, (res) => {
          if (!res.ok) toast.error(translate(res.error));
        }),
      gameAgain: () => getSocket().emit("game:again"),
      quitGame: () => {
        set({ game: null });
        getSocket().emit("game:quit");
      },
      _onGame: ({ game, note }) => {
        const name = get().stranger?.nickname ?? "Stranger";
        const invited = game?.status === "invited" && !game.invitedByMe && get().game?.id !== game.id;
        if (invited) {
          if (!get().muted) sounds.nudge();
          if (get().notify) void notify(translate("{name} wants to play", { name }), translate(game.kind === "tic-tac-toe" ? "Tic-tac-toe" : "Would you rather"), "usap-game");
        }
        if (note === "declined") toast(translate("{name} said no thanks", { name }));
        if (note === "closed") toast(translate("{name} closed the game", { name }));
        set({ game });
      },

      editMessage: (messageId, raw) => {
        const text = raw.trim();
        const before = get().messages.find((m) => m.id === messageId);
        set({ editingId: null });
        if (!text || !before || before.from !== "me" || before.unsent || get().status !== "chatting") return;
        if (text === before.text) return;
        set((s) => ({ messages: s.messages.map((m) => (m.id === messageId ? withEdit(m, text) : m)) }));
        getSocket().emit("chat:edit", { messageId, text }, (res) => {
          set((s) => ({
            messages: s.messages.map((m) => {
              if (m.id !== messageId) return m;
              if (res.ok && res.data) return { ...m, text: res.data.text };
              if (!res.ok) toast.error(translate(res.error));
              return before;
            }),
          }));
        });
      },

      unsend: (messageId) => {
        if (get().status !== "chatting") return;
        const before = get().messages.find((m) => m.id === messageId);
        if (!before || before.from !== "me") return;
        set((s) => ({
          messages: s.messages.map((m) => (m.id === messageId ? { ...m, text: "", unsent: true, reactions: {}, history: undefined } : m)),
          replyingTo: s.replyingTo === messageId ? null : s.replyingTo,
          editingId: s.editingId === messageId ? null : s.editingId,
        }));
        getSocket().emit("chat:unsend", { messageId }, (res) => {
          if (res.ok) return;
          toast.error(translate(res.error));
          set((s) => ({ messages: s.messages.map((m) => (m.id === messageId ? before : m)) }));
        });
      },

      removeForMe: (messageId) =>
        set((s) => ({
          messages: s.messages.filter((m) => m.id !== messageId),
          replyingTo: s.replyingTo === messageId ? null : s.replyingTo,
        })),

      rated: false,
      rateChat: (good) => {
        if (get().status !== "ended" || get().rated) return;
        set({ rated: true });
        getSocket().emit("chat:rate", { good });
      },
      report: (reason) =>
        new Promise((resolve) => {
          getSocket().emit("chat:report", { reason }, (res) => resolve(res.ok ? { ok: true } : { ok: false, error: res.error }));
        }),
      addInterest: (raw) => {
        const interest = normalize(raw);
        const { interests } = get();
        if (!interest || interests.includes(interest) || interests.length >= MAX_INTERESTS) return;
        set({ interests: [...interests, interest] });
      },
      removeInterest: (interest) => set({ interests: get().interests.filter((i) => i !== interest) }),

      startSearch: () => {
        if (get().rulesAccepted < RULES_VERSION) return;
        const socket = getSocket();
        set({
          status: socket.connected ? "searching" : "connecting",
          messages: [],
          replyingTo: null,
          editingId: null,
          stranger: null,
          commonInterests: [],
          sharedLanguage: null,
          sharedTopic: null,
          seenId: null,
          pendingDraft: null,
          translatable: {},
          translations: {},
          strangerTyping: false,
          strangerAway: false,
          nudgedAt: null,
          game: null,
          endReason: null,
          matchedAt: null,
        });
        if (!socket.connected) {
          socket.connect(); // _onConnect will join the queue
          return;
        }
        joinQueue(get());
      },

      cancelSearch: () => {
        getSocket().emit("queue:leave");
        set({ status: "idle" });
      },

      leaveChat: () => {
        const { status } = get();
        if (status === "chatting") getSocket().emit("chat:leave");
        else if (status === "searching" || status === "connecting") getSocket().emit("queue:leave");
      },

      sendMessage: (raw) => {
        const text = raw.trim();
        if (!text || get().status !== "chatting") return;
        const tempId = crypto.randomUUID();
        const replyTo = get().replyingTo ?? undefined;
        set((s) => ({
          replyingTo: null,
          editingId: null,
          nudgedAt: null,
          messages: [...s.messages, { id: tempId, from: "me", text, ts: Date.now(), receivedAt: Date.now(), status: "sending", reactions: {}, replyTo }],
        }));
        getSocket().emit("chat:message", { text, replyTo }, (res) => {
          set((s) => ({
            messages: s.messages.map((m) => {
              if (m.id !== tempId) return m;
              // The server may have masked offensive words: show what the stranger actually got.
              if (res.ok && res.data) return { ...m, id: res.data.id, text: res.data.text, ts: res.data.ts, status: "sent" };
              if (!res.ok) toast.error(translate(res.error));
              return { ...m, status: "failed" };
            }),
          }));
        });
      },

      setTyping: (typing) => {
        if (get().status === "chatting") getSocket().emit("chat:typing", typing);
      },

      reportPresence: (away) => {
        if (get().status === "chatting") getSocket().emit("chat:presence", { away });
      },
      nudge: () =>
        new Promise((resolve) => {
          if (get().status !== "chatting") return resolve(false);
          getSocket().emit("chat:nudge", (res) => {
            if (!res.ok) toast.error(translate(res.error));
            resolve(res.ok);
          });
        }),
      dismissNudge: () => set({ nudgedAt: null }),

      _onConnect: () => {
        set({ connected: true, connectError: false });
        if (get().status === "connecting" || get().status === "searching") {
          set({ status: "searching" });
          joinQueue(get());
        }
      },
      _onDisconnect: () => {
        const { status } = get();
        set({ connected: false, strangerTyping: false });
        if (status === "chatting") get()._onEnded("connection-lost");
        else if (status === "searching") set({ status: "connecting" });
      },
      _onSearching: () => set({ status: "searching" }),
      _onMatched: ({ stranger, you, commonInterests, sharedLanguage, sharedTopic }) => {
        set({ rated: false });
        if (!get().muted) sounds.match();
        if (get().notify) void notify(translate("You're matched"), translate("Say hi to {name}", { name: stranger.nickname }), "usap-match");
        lastSeenSent = null;
        set({
          status: "chatting",
          stranger,
          me: you,
          commonInterests,
          sharedLanguage: sharedLanguage ?? null,
          sharedTopic: sharedTopic ?? null,
          messages: [],
          seenId: null,
          pendingDraft: null,
          translatable: {},
          translations: {},
          replyingTo: null,
          editingId: null,
          strangerTyping: false,
          strangerAway: false,
          nudgedAt: null,
          game: null,
          endReason: null,
          matchedAt: Date.now(),
        });
      },
      _onMessage: ({ id, text, ts, replyTo }) => {
        if (!get().muted) sounds.message();
        if (get().notify) void notify(get().stranger?.nickname ?? translate("Stranger"), text, "usap-message");
        set((s) => ({
          strangerTyping: false,
          strangerAway: false,
          messages: [...s.messages, { id, text, ts, replyTo, receivedAt: Date.now(), from: "stranger", status: "sent", reactions: {} }],
        }));
        // In another language? Offer "See translation" (checked on this device, in the background).
        void translatableLanguage(text).then((from) => {
          if (from && get().messages.some((m) => m.id === id)) set((s) => ({ translatable: { ...s.translatable, [id]: from } }));
        });
      },
      _onReaction: ({ messageId, reaction }) =>
        set((s) => ({
          messages: s.messages.map((m) =>
            m.id === messageId ? { ...m, reactions: { ...m.reactions, stranger: reaction ?? undefined } } : m,
          ),
        })),
      _onUnsent: ({ messageId }) =>
        set((s) => ({
          messages: s.messages.map((m) => (m.id === messageId ? { ...m, text: "", unsent: true, reactions: {}, history: undefined } : m)),
          replyingTo: s.replyingTo === messageId ? null : s.replyingTo,
        })),
      _onEdited: ({ messageId, text }) => {
        set((s) => {
          const translations = { ...s.translations };
          const translatable = { ...s.translatable };
          delete translations[messageId];
          delete translatable[messageId];
          return {
            messages: s.messages.map((m) => (m.id === messageId && m.from === "stranger" && !m.unsent ? withEdit(m, text) : m)),
            translations,
            translatable,
          };
        });
        void translatableLanguage(text).then((from) => {
          if (from && get().messages.some((m) => m.id === messageId)) set((s) => ({ translatable: { ...s.translatable, [messageId]: from } }));
        });
      },
      _onSeen: ({ messageId }) => set({ seenId: messageId }),
      _onTyping: (strangerTyping) => set(strangerTyping ? { strangerTyping, strangerAway: false } : { strangerTyping }),
      _onPresence: ({ away }) => set({ strangerAway: away }),
      _onNudge: () => {
        if (!get().muted) sounds.nudge();
        const name = get().stranger?.nickname ?? "Stranger";
        if (get().notify) void notify(translate("{name} nudged you", { name }), translate("Are you still there?"), "usap-nudge");
        set({ nudgedAt: Date.now() });
      },
      _onEnded: (endReason) => set({ status: "ended", endReason, strangerTyping: false, replyingTo: null }),
    }),
    {
      name: "usap-prefs",
      storage: createJSONStorage(() => window.localStorage),
      partialize: (s) => ({
        nickname: s.nickname,
        interests: s.interests,
        muted: s.muted,
        rulesAccepted: s.rulesAccepted,
        notify: s.notify,
        language: s.language,
        preferNearby: s.preferNearby,
      }),
      // Rehydrated on the client by useChatSocket() to avoid SSR hydration mismatches.
      skipHydration: true,
    },
  ),
);
