import { toast } from "sonner";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { getSocket } from "@/lib/socket";
import type { EndReason, MatchPayload, Reaction, ReportReason } from "@/lib/socket-events";
import { sounds } from "@/lib/sounds";

export type ChatStatus = "idle" | "connecting" | "searching" | "chatting" | "ended";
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
}

interface ChatState {
  // persisted preferences
  nickname: string;
  interests: string[];
  muted: boolean;

  // live session
  status: ChatStatus;
  connected: boolean;
  connectError: boolean;
  stranger: MatchPayload["stranger"] | null;
  /** How the stranger sees you in this chat. */
  me: MatchPayload["you"] | null;
  commonInterests: string[];
  messages: UiMessage[];
  /** Message the composer is replying to. */
  replyingTo: string | null;
  strangerTyping: boolean;
  endReason: LocalEndReason | null;
  matchedAt: number | null;

  setNickname: (nickname: string) => void;
  toggleMuted: () => void;
  react: (messageId: string, reaction: Reaction | null) => void;
  setReplyingTo: (messageId: string | null) => void;
  /** Unsend your own message for everyone. */
  unsend: (messageId: string) => void;
  /** Hide a message only on your side. */
  removeForMe: (messageId: string) => void;
  report: (reason: ReportReason) => Promise<{ ok: boolean; error?: string }>;
  addInterest: (interest: string) => void;
  removeInterest: (interest: string) => void;

  startSearch: () => void;
  cancelSearch: () => void;
  leaveChat: () => void;
  sendMessage: (text: string) => void;
  setTyping: (typing: boolean) => void;

  // socket -> store
  _onConnect: () => void;
  _onDisconnect: () => void;
  _onSearching: () => void;
  _onMatched: (payload: MatchPayload) => void;
  _onMessage: (msg: { id: string; text: string; ts: number; replyTo?: string }) => void;
  _onTyping: (typing: boolean) => void;
  _onReaction: (payload: { messageId: string; reaction: Reaction | null }) => void;
  _onUnsent: (payload: { messageId: string }) => void;
  _onEnded: (reason: LocalEndReason) => void;
}

const MAX_INTERESTS = 8;
const normalize = (s: string) => s.trim().toLowerCase().replace(/^#/, "").slice(0, 24);

export const useChatStore = create<ChatState>()(
  persist(
    (set, get) => ({
      nickname: "",
      interests: [],
      muted: false,

      status: "idle",
      connected: false,
      connectError: false,
      stranger: null,
      me: null,
      commonInterests: [],
      messages: [],
      replyingTo: null,
      strangerTyping: false,
      endReason: null,
      matchedAt: null,

      setNickname: (nickname) => set({ nickname: nickname.slice(0, 20) }),
      toggleMuted: () => set({ muted: !get().muted }),

      react: (messageId, reaction) => {
        if (get().status !== "chatting") return;
        set((s) => ({
          messages: s.messages.map((m) =>
            m.id === messageId ? { ...m, reactions: { ...m.reactions, me: reaction ?? undefined } } : m,
          ),
        }));
        getSocket().emit("chat:react", { messageId, reaction });
      },

      setReplyingTo: (replyingTo) => set({ replyingTo }),

      unsend: (messageId) => {
        if (get().status !== "chatting") return;
        const before = get().messages.find((m) => m.id === messageId);
        if (!before || before.from !== "me") return;
        set((s) => ({
          messages: s.messages.map((m) => (m.id === messageId ? { ...m, text: "", unsent: true, reactions: {} } : m)),
          replyingTo: s.replyingTo === messageId ? null : s.replyingTo,
        }));
        getSocket().emit("chat:unsend", { messageId }, (res) => {
          if (res.ok) return;
          toast.error(res.error);
          set((s) => ({ messages: s.messages.map((m) => (m.id === messageId ? before : m)) }));
        });
      },

      removeForMe: (messageId) =>
        set((s) => ({
          messages: s.messages.filter((m) => m.id !== messageId),
          replyingTo: s.replyingTo === messageId ? null : s.replyingTo,
        })),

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
        const socket = getSocket();
        set({
          status: socket.connected ? "searching" : "connecting",
          messages: [],
          replyingTo: null,
          stranger: null,
          commonInterests: [],
          strangerTyping: false,
          endReason: null,
          matchedAt: null,
        });
        if (!socket.connected) {
          socket.connect(); // _onConnect will join the queue
          return;
        }
        const { nickname, interests } = get();
        socket.emit("queue:join", { nickname: nickname || undefined, interests });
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
          messages: [...s.messages, { id: tempId, from: "me", text, ts: Date.now(), receivedAt: Date.now(), status: "sending", reactions: {}, replyTo }],
        }));
        getSocket().emit("chat:message", { text, replyTo }, (res) => {
          set((s) => ({
            messages: s.messages.map((m) => {
              if (m.id !== tempId) return m;
              if (res.ok && res.data) return { ...m, id: res.data.id, ts: res.data.ts, status: "sent" };
              if (!res.ok) toast.error(res.error);
              return { ...m, status: "failed" };
            }),
          }));
        });
      },

      setTyping: (typing) => {
        if (get().status === "chatting") getSocket().emit("chat:typing", typing);
      },

      _onConnect: () => {
        set({ connected: true, connectError: false });
        const { status, nickname, interests } = get();
        if (status === "connecting" || status === "searching") {
          set({ status: "searching" });
          getSocket().emit("queue:join", { nickname: nickname || undefined, interests });
        }
      },
      _onDisconnect: () => {
        const { status } = get();
        set({ connected: false, strangerTyping: false });
        if (status === "chatting") get()._onEnded("connection-lost");
        else if (status === "searching") set({ status: "connecting" });
      },
      _onSearching: () => set({ status: "searching" }),
      _onMatched: ({ stranger, you, commonInterests }) => {
        if (!get().muted) sounds.match();
        set({
          status: "chatting",
          stranger,
          me: you,
          commonInterests,
          messages: [],
          replyingTo: null,
          strangerTyping: false,
          endReason: null,
          matchedAt: Date.now(),
        });
      },
      _onMessage: ({ id, text, ts, replyTo }) => {
        if (!get().muted) sounds.message();
        set((s) => ({
          strangerTyping: false,
          messages: [...s.messages, { id, text, ts, replyTo, receivedAt: Date.now(), from: "stranger", status: "sent", reactions: {} }],
        }));
      },
      _onReaction: ({ messageId, reaction }) =>
        set((s) => ({
          messages: s.messages.map((m) =>
            m.id === messageId ? { ...m, reactions: { ...m.reactions, stranger: reaction ?? undefined } } : m,
          ),
        })),
      _onUnsent: ({ messageId }) =>
        set((s) => ({
          messages: s.messages.map((m) => (m.id === messageId ? { ...m, text: "", unsent: true, reactions: {} } : m)),
          replyingTo: s.replyingTo === messageId ? null : s.replyingTo,
        })),
      _onTyping: (strangerTyping) => set({ strangerTyping }),
      _onEnded: (endReason) => set({ status: "ended", endReason, strangerTyping: false, replyingTo: null }),
    }),
    {
      name: "usap-prefs",
      storage: createJSONStorage(() => window.localStorage),
      partialize: (s) => ({ nickname: s.nickname, interests: s.interests, muted: s.muted }),
      // Rehydrated on the client in <Providers /> to avoid SSR hydration mismatches.
      skipHydration: true,
    },
  ),
);
