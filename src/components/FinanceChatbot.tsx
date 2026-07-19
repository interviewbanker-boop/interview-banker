"use client";

import { useState, useRef, useEffect } from "react";
import { cn } from "@/lib/utils";
import { SparklesIcon, XIcon, MessageCircleIcon, Loader2Icon, MailIcon } from "lucide-react";

function SendIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="22" y1="2" x2="11" y2="13" /><polygon points="22 2 15 22 11 13 2 9 22 2" />
    </svg>
  );
}

interface Message { role: "user" | "bot" | "system"; text: string; isEscalation?: boolean; }

// Quick-start suggested questions based on actual FAQ content
const QUICK_STARTS = [
  "How does Live Coach work?",
  "What's included in Pro vs Premium?",
  "How do I practice interview questions?",
  "How do I track my applications?",
  "Can I use this on my phone?",
];

export default function FinanceChatbot() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { role: "bot", text: `Hi! I'm your InterviewBanker assistant — here to help you with the website and its features. Need help navigating, managing your account, practicing interview questions, understanding plans, or troubleshooting? Just ask!` },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [lastQuery, setLastQuery] = useState("");
  const [emailSending, setEmailSending] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  const askFAQ = async (query: string): Promise<{ answer: string; confidence: "high" | "medium" | "low"; found: boolean }> => {
    try {
      const res = await fetch("/api/faq/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query }),
      });
      if (!res.ok) throw new Error("API failed");
      const data = await res.json();
      return {
        answer: data.answer || "I couldn't find a specific answer to your question.",
        confidence: data.confidence || "medium",
        found: data.found ?? false,
      };
    } catch {
      // Fallback: try keyword matching locally
      const { searchFAQs } = await import("@/lib/faqDatabase");
      const result = searchFAQs(query);
      return {
        answer: result?.answer || "I couldn't find an answer. Try rephrasing or contact support.",
        confidence: result ? "medium" : "low",
        found: !!result,
      };
    }
  };

  const send = async () => {
    const text = input.trim();
    if (!text || loading) return;
    setMessages((prev) => [...prev, { role: "user", text }]);
    setInput("");
    setLoading(true);
    setLastQuery(text);

    const result = await askFAQ(text);
    const message: Message = { role: "bot", text: result.answer };
    // If low confidence, add escalation hint
    if (result.confidence === "low") {
      message.isEscalation = true;
    }
    setMessages((prev) => [...prev, message]);
    setLoading(false);
  };

  const handleQuickStart = (q: string) => {
    setInput(q);
    // Auto-send after a brief moment
    setTimeout(() => {
      setMessages((prev) => [...prev, { role: "user", text: q }]);
      setInput("");
      setLoading(true);
      setLastQuery(q);
      askFAQ(q).then(result => {
        const message: Message = { role: "bot", text: result.answer };
        if (result.confidence === "low") message.isEscalation = true;
        setMessages((prev) => [...prev, message]);
        setLoading(false);
      });
    }, 100);
  };

  const handleEscalateToSupport = async () => {
    setEmailSending(true);
    try {
      const res = await fetch("/api/email/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to: process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "interviewbanker@gmail.com",
          subject: `Support Request — Chatbot Escalation`,
          text: `A user has requested support after the chatbot could not resolve their question.\n\nLast query: "${lastQuery}"\n\nPlease follow up with the user directly.`,
        }),
      });
      if (res.ok) {
        setEmailSent(true);
        setMessages((prev) => [...prev, {
          role: "system",
          text: "✅ Your support request has been sent. We will follow up with you by email, typically within 24 hours.",
        }]);
      } else {
        setMessages((prev) => [...prev, {
          role: "system",
          text: "⚠️ Couldn't send the support request. Please email us directly at interviewbanker@gmail.com.",
        }]);
      }
    } catch {
      setMessages((prev) => [...prev, {
        role: "system",
        text: "⚠️ Couldn't send the support request. Please email us directly at interviewbanker@gmail.com.",
      }]);
    } finally {
      setEmailSending(false);
    }
  };

  const handleKey = (e: React.KeyboardEvent) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } };

  // Show quick-starts only when chat first opens with just the greeting
  const showQuickStarts = messages.length === 1 && !loading;

  return (
    <>
      {/* Chat toggle button */}
      {!open && (
        <button
          onClick={() => setOpen(true)}
          className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full bg-gradient-brand text-white shadow-lg hover:shadow-xl transition-shadow duration-200 flex items-center justify-center"
          aria-label="Open help assistant"
        >
          <MessageCircleIcon size={24} />
        </button>
      )}

      {/* Chat window */}
      {open && (
        <div className="fixed bottom-6 right-6 z-50 w-96 h-[520px] bg-white border border-border rounded-2xl shadow-2xl flex flex-col overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 bg-gradient-brand text-white shrink-0">
            <div className="flex items-center gap-2">
              <SparklesIcon size={18} />
              <span className="font-semibold text-sm">Help Assistant</span>
            </div>
            <button onClick={() => setOpen(false)} className="hover:bg-white/20 rounded-lg p-1 transition-colors">
              <XIcon size={16} />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {messages.map((m, i) => (
              <div key={i}>
                <div className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}>
                  <div className={cn(
                    "max-w-[85%] rounded-xl px-4 py-2.5 text-sm leading-relaxed",
                    m.role === "user" ? "bg-primary text-white" :
                    m.role === "system" ? "bg-green-50 border border-green-200 text-green-800" :
                    "bg-muted/50 text-foreground"
                  )}>
                    {m.text}
                  </div>
                </div>
                {/* Escalation action — shown after bot message with low confidence */}
                {m.role === "bot" && m.isEscalation && !emailSent && (
                  <div className="flex justify-start mt-1.5">
                    <button
                      onClick={handleEscalateToSupport}
                      disabled={emailSending}
                      className="flex items-center gap-1.5 text-xs text-primary font-medium hover:underline disabled:opacity-50"
                    >
                      {emailSending ? (
                        <><Loader2Icon size={12} className="animate-spin" /> Sending...</>
                      ) : (
                        <><MailIcon size={12} /> Did not help? Send to support</>
                      )}
                    </button>
                  </div>
                )}
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="bg-muted/50 rounded-xl px-4 py-2.5">
                  <Loader2Icon size={16} className="animate-spin text-muted-foreground" />
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Quick-start suggested chips */}
          {showQuickStarts && (
            <div className="px-4 pb-2 space-y-1.5 shrink-0">
              <p className="text-[10px] text-muted-foreground font-medium">Quick questions:</p>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_STARTS.map((q, i) => (
                  <button
                    key={i}
                    onClick={() => handleQuickStart(q)}
                    className="text-[10px] bg-muted/50 hover:bg-muted text-muted-foreground hover:text-foreground px-2.5 py-1.5 rounded-full transition-colors text-left border border-border/50"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Input */}
          <div className="p-3 border-t border-border shrink-0">
            <div className="flex gap-2">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKey}
                placeholder="Ask about the website or its features..."
                className="flex-1 border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                disabled={loading}
              />
              <button
                onClick={send}
                disabled={!input.trim() || loading}
                className="bg-primary text-white rounded-lg px-3 py-2 hover:opacity-90 disabled:opacity-40 transition-opacity"
              >
                {loading ? <Loader2Icon size={16} className="animate-spin" /> : <SendIcon size={16} />}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
