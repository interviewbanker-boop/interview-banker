"use client";

import dynamic from "next/dynamic";

const FinanceChatbot = dynamic(() => import("@/components/FinanceChatbot"), { ssr: false });

export default function ChatbotWrapper() {
  return <FinanceChatbot />;
}
