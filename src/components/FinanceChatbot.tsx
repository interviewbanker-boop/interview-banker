"use client";

import { useState, useRef, useEffect } from "react";
import { cn } from "@/lib/utils";
import { searchFAQs, ALL_FAQS } from "@/lib/faqDatabase";
import { SparklesIcon, XIcon, MessageCircleIcon } from "@/components/icons";

function SendIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="22" y1="2" x2="11" y2="13" /><polygon points="22 2 15 22 11 13 2 9 22 2" />
    </svg>
  );
}

interface Message { role: "user" | "bot"; text: string; }

function findBestMatch(query: string) {
  return searchFAQs(query);
}

export default function FinanceChatbot() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { role: "bot", text: `Hi! I'm your InterviewBanker assistant. I have ${ALL_FAQS.length}+ answers across: Account Help, Features, Technical Support, Interview Tips, Valuation, LBO, M&A, Accounting, Markets, PE, and IB. Ask me anything!` },
  ]);
  const [input, setInput] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  const send = () => {
    const text = input.trim();
    if (!text) return;
    setMessages((prev) => [...prev, { role: "user", text }]);
    setInput("");

    const faq = findBestMatch(text);
    setTimeout(() => {
      if (faq) {
        const links: Record<string, string> = {
          Valuation: "/app/quizzes/valuation-methods",
          LBO: "/app/quizzes/lbo-basics",
          "M&A": "/app/quizzes/ma-deal-mechanics",
          Accounting: "/app/quizzes/accounting-crash",
          Markets: "/app/quizzes/market-knowledge",
          "Private Equity": "/app/quizzes/lbo-basics",
          "Investment Banking": "/app/quizzes/ib-fundamentals",
          Account: "/app/settings/profile",
          Features: "/get-started",
          Technical: "/docs",
          Tips: "/get-started",
        };
        const link = links[faq.category];
        const footer = link
          ? `\n—  Practice this topic: ${link}`
          : `\n—  ${faq.category}`;
        setMessages((prev) => [...prev, { role: "bot", text: `${faq.answer}${footer}` }]);
      } else {
        setMessages((prev) => [...prev, {
          role: "bot",
          text: `I have ${ALL_FAQS.length}+ FAQs across these categories: Account, Features, Technical, Tips, Valuation, LBO, M&A, Accounting, Markets, Private Equity, Investment Banking. Try rephrasing your question or ask about: creating an account, recording interviews, DCF valuation, LBO mechanics, or interview tips.`,
        }]);
      }
    }, 600);
  };

  const handleKey = (e: React.KeyboardEvent) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } };

  return (
    <>
      {/* Chat toggle button */}
      {!open && (
        <button
          onClick={() => setOpen(true)}
          className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full bg-gradient-brand text-white shadow-xl hover:scale-110 transition-all flex items-center justify-center"
          aria-label="Open finance chatbot"
        >
          <MessageCircleIcon size={24} />
        </button>
      )}

      {/* Chat window */}
      {open && (
        <div className="fixed bottom-6 right-6 z-50 w-96 h-[500px] bg-white border border-border rounded-2xl shadow-2xl flex flex-col overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 bg-gradient-brand text-white shrink-0">
            <div className="flex items-center gap-2">
              <SparklesIcon size={18} />
              <span className="font-semibold text-sm">Finance Coach</span>
            </div>
            <button onClick={() => setOpen(false)} className="hover:bg-white/20 rounded-lg p-1 transition-colors">
              <XIcon size={16} />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {messages.map((m, i) => (
              <div key={i} className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}>
                <div className={cn(
                  "max-w-[85%] rounded-xl px-4 py-2.5 text-sm leading-relaxed",
                  m.role === "user" ? "bg-primary text-white" : "bg-muted/50 text-foreground"
                )}>
                  {m.text}
                </div>
              </div>
            ))}
            <div ref={endRef} />
          </div>

          {/* Input */}
          <div className="p-3 border-t border-border shrink-0">
            <div className="flex gap-2">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKey}
                placeholder="Ask a finance question..."
                className="flex-1 border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
              <button
                onClick={send}
                disabled={!input.trim()}
                className="bg-primary text-white rounded-lg px-3 py-2 hover:opacity-90 disabled:opacity-40 transition-opacity"
              >
                <SendIcon size={16} />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
