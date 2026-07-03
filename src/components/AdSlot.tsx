"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/useAuth";
import { getEffectivePlan } from "@/lib/plans";

const ADSENSE_CLIENT_ID = process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID || "";
const AD_SLOT_ID = process.env.NEXT_PUBLIC_ADSENSE_AD_SLOT_ID || "";

let adScriptLoaded = false;
function loadAdSenseScript(): void {
  if (adScriptLoaded || typeof window === "undefined") return;
  if (!ADSENSE_CLIENT_ID) return;
  const existing = document.querySelector('script[src*="adsbygoogle"]');
  if (existing) { adScriptLoaded = true; return; }
  const script = document.createElement("script");
  script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT_ID}`;
  script.async = true; script.crossOrigin = "anonymous";
  document.head.appendChild(script);
  adScriptLoaded = true;
}
function pushAd(): void {
  if (typeof window === "undefined") return;
  try { (window as unknown as { adsbygoogle?: { push: (o: object) => void } }).adsbygoogle?.push?.({}); } catch {}
}

export default function AdSlot() {
  const { user } = useAuth();
  const [effectivePlan, setEffectivePlan] = useState<string>("free");

  useEffect(() => {
    // Read sub data + dev override from localStorage (must be in effect — avoids render-cycle issues)
    let subPlan = "free";
    try {
      const raw = localStorage.getItem("ib_subscription");
      if (raw) { const d = JSON.parse(raw); if (d.status === "active" || d.status === "trialing") subPlan = d.plan; }
    } catch {}
    setEffectivePlan(getEffectivePlan(subPlan));
  }, [user?.isPremium]);

  const isFree = effectivePlan === "free" && !user?.isGuest;
  const visible = isFree && !!ADSENSE_CLIENT_ID && !!AD_SLOT_ID;

  useEffect(() => {
    if (!isFree) return;
    loadAdSenseScript();
    setTimeout(pushAd, 200);
  }, [isFree]);

  if (!visible) return null;

  return (
    <div className="w-40 flex-shrink-0 hidden xl:block">
      <div className="sticky top-20 space-y-2">
        <p className="text-[9px] text-muted-foreground uppercase tracking-wider text-center font-medium">
          Advertisement
        </p>
        <div className="bg-muted/30 border border-border rounded-xl overflow-hidden min-h-[400px] flex items-center justify-center">
          <ins
            className="adsbygoogle"
            style={{ display: "block", width: "160px", height: "600px" }}
            data-ad-client={ADSENSE_CLIENT_ID}
            data-ad-slot={AD_SLOT_ID}
            data-ad-format="vertical"
            data-full-width-responsive="false"
          />
        </div>
      </div>
    </div>
  );
}
