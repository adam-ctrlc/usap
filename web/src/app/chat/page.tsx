import type { Metadata } from "next";
import { ChatRoom } from "@/components/chat/chat-room";

export const metadata: Metadata = {
  title: "Chatting - usap",
};

export default function ChatPage() {
  return <ChatRoom />;
}
