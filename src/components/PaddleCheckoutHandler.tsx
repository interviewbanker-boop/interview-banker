"use client";

import { useState, useEffect, useRef } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { loadPaddleJs, initPaddleJs } from "@/lib/paddle";

/**
 * Detects Paddle _ptxn checkout parameter in URL and initializes Paddle.js
 * to render the inline checkout overlay. Must be inside a Suspense boundary
 * because useSearchParams() triggers client-side rendering.
 */
export default function PaddleCheckoutHandler() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const ptxn = searchParams.get("_ptxn");
  const [status, setStatus] = useState<"loading" | "error" | "ready">("loading");
  const [errorDetail, setErrorDetail] = useState<string>("");
  const completedRef = useRef(false);

  useEffect(() => {
    if (!ptxn) return;

    setStatus("loading");
    completedRef.current = false;

    loadPaddleJs().then(() => {
      const ok = initPaddleJs((event) => {
        console.log("[Paddle] Event:", event.name, event.data);
        if (event.name === "checkout.completed") {
          completedRef.current = true;
          const data = event.data as Record<string, unknown> | undefined;
          console.log("[Paddle] Checkout completed:", data?.transaction_id);
          const url = new URL(window.location.href);
          url.searchParams.delete("_ptxn");
          url.pathname = "/app/subscription";
          url.searchParams.set("checkout", "success");
          router.replace(url.pathname + url.search);
        }
        if (event.name === "checkout.closed") {
          // If closed WITHOUT completing, discard the optimistic entitlement
          // write so the user doesn't get free access without purchasing.
          if (!completedRef.current) {
            try {
              const raw = localStorage.getItem("ib_subscription");
              if (raw) {
                const sub = JSON.parse(raw);
                if (sub.status === "trialing" && !sub.paddleSubId) {
                  localStorage.removeItem("ib_subscription");
                  console.log("[Paddle] Checkout closed without completing — removed optimistic entitlement");
                }
              }
            } catch {}
          }
          const url = new URL(window.location.href);
          url.searchParams.delete("_ptxn");
          router.replace(url.pathname + url.search);
        }
        if (event.name === "checkout.error") {
          const data = event.data as Record<string, unknown> | undefined;
          try {
            console.error("[Paddle] Checkout error:", data ? JSON.stringify(data) : "(no event data — likely a network/proxy block; see Network tab)");
          } catch { console.error("[Paddle] Checkout error: (non-serializable data — see Network tab)"); }
          const err = (data?.error ?? data) as Record<string, unknown> | undefined;
          setErrorDetail(String(err?.detail || err?.message || err?.code || ""));
          setStatus("error");
        }
      });

      if (ok) {
        setStatus("ready");
        // Paddle.js auto-detects _ptxn in URL after Initialize() and opens the overlay
      } else {
        setStatus("error");
      }
    });
  }, [ptxn, router]);

  if (!ptxn) return null;

  if (status === "loading") {
    return (
      <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50">
        <div className="bg-white rounded-2xl shadow-xl p-8 text-center max-w-sm mx-4 space-y-4">
          <div className="flex items-center justify-center gap-2">
            <div className="w-3 h-3 bg-primary rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
            <div className="w-3 h-3 bg-primary rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
            <div className="w-3 h-3 bg-primary rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
          </div>
          <p className="text-sm text-muted-foreground">Opening secure checkout…</p>
        </div>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50">
        <div className="bg-white rounded-2xl shadow-xl p-8 text-center max-w-sm mx-4 space-y-4">
          <div className="text-4xl">⚠️</div>
          <h3 className="font-semibold text-foreground">Checkout Unavailable</h3>
          {errorDetail ? (
            <p className="text-sm text-muted-foreground">Paddle reported: {errorDetail}</p>
          ) : (
            <p className="text-sm text-muted-foreground">
              Paddle checkout could not start. Check the browser console for the
              underlying error (common causes: invalid client-side token, network
              interference, or a transaction that is no longer open).
            </p>
          )}
          <p className="text-xs text-muted-foreground">
            If this mentions the client token, verify NEXT_PUBLIC_PADDLE_CLIENT_TOKEN
            against Paddle Dashboard → Developer Tools → Authentication → Client-side tokens.
          </p>
          <button
            onClick={() => {
              const url = new URL(window.location.href);
              url.searchParams.delete("_ptxn");
              router.replace("/app/subscription");
            }}
            className="inline-block bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:opacity-90"
          >
            Back to Subscription
          </button>
        </div>
      </div>
    );
  }

  // status === "ready" — Paddle.js overlay is now open, render nothing
  return null;
}
