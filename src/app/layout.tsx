import { Suspense } from "react";
import type { Metadata } from "next";
import { AuthProvider } from "@/lib/useAuth";
import { FirebaseAuthProvider } from "@/lib/firebase-auth";
import ChatbotWrapper from "@/components/ChatbotWrapper";
import PaddleCheckoutHandler from "@/components/PaddleCheckoutHandler";
import "./globals.css";

export const metadata: Metadata = {
  title: "InterviewBanker — AI-Powered Finance Interview Preparation Platform",
  description:
    "Master investment banking, private equity, and finance interviews with AI-powered feedback, real-time coaching, quizzes, and comprehensive study tools.",
  keywords: [
    "finance interview prep", "investment banking", "private equity", "AI interview coach",
    "interview practice", "DCF", "LBO", "valuation", "interview questions", "InterviewBanker",
  ],
  authors: [{ name: "InterviewBanker" }],
  creator: "InterviewBanker",
  publisher: "InterviewBanker",
  robots: { index: true, follow: true },
  openGraph: {
    title: "InterviewBanker — AI-Powered Finance Interview Prep",
    description: "Master finance interviews with AI-powered feedback and comprehensive study tools. Land your dream job in investment banking, private equity, and more.",
    type: "website",
    locale: "en_US",
    siteName: "InterviewBanker",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased scroll-smooth">
      <head>
        <link
          rel="icon"
          href="/logo-icon.png"
        />
      </head>
      <body className="min-h-full flex flex-col">
        <Suspense fallback={null}>
          <PaddleCheckoutHandler />
        </Suspense>
        <FirebaseAuthProvider>
          <AuthProvider>{children}</AuthProvider>
        </FirebaseAuthProvider>
        <ChatbotWrapper />
      </body>
    </html>
  );
}
