"use client";

import { useState, useEffect, useRef } from "react";
import { PADDLE_PRICES, getPriceId } from "@/lib/paddle";

// ── Types ────────────────────────────────────────────────

export interface LocalizedPrice {
  /** Human-readable formatted price, e.g. "$32.83" or "€29.99" */
  formatted: string;
  /** ISO 4217 currency code, e.g. "USD", "EUR" */
  currencyCode: string;
  /** Raw decimal amount string (Paddle returns lowest-denom, e.g. "2999" = €29.99) */
  amount: string;
}

export interface LocalizedPrices {
  pro: { monthly: LocalizedPrice; yearly: LocalizedPrice };
  premium: { monthly: LocalizedPrice; yearly: LocalizedPrice };
  currencyCode: string;
  loading: boolean;
}

// ── Fallback (hardcoded EUR — matches Paddle base currency) ─

function fallbackPrice(amount: string, currency: string): LocalizedPrice {
  const n = parseFloat(amount);
  const fmt = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: n % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return { formatted: fmt.format(n), currencyCode: currency, amount };
}

function fallbackPrices(): LocalizedPrices {
  return {
    pro: {
      monthly: fallbackPrice(PADDLE_PRICES.pro.monthly.amount, PADDLE_PRICES.pro.monthly.currency),
      yearly: fallbackPrice(PADDLE_PRICES.pro.yearly.amount, PADDLE_PRICES.pro.yearly.currency),
    },
    premium: {
      monthly: fallbackPrice(PADDLE_PRICES.premium.monthly.amount, PADDLE_PRICES.premium.monthly.currency),
      yearly: fallbackPrice(PADDLE_PRICES.premium.yearly.amount, PADDLE_PRICES.premium.yearly.currency),
    },
    currencyCode: "EUR",
    loading: false,
  };
}

// ── Helpers ───────────────────────────────────────────────

// Map price IDs to plan/period pairs (inverted from getPriceId)
function allPriceIds(): { plan: "pro" | "premium"; period: "monthly" | "yearly"; id: string }[] {
  const result: { plan: "pro" | "premium"; period: "monthly" | "yearly"; id: string }[] = [];
  for (const plan of ["pro", "premium"] as const) {
    for (const period of ["monthly", "yearly"] as const) {
      const id = getPriceId(plan, period);
      if (id) result.push({ plan, period, id });
    }
  }
  return result;
}

// ── Module-level cache ──────────────────────────────────
let cachedResult: LocalizedPrices | null = null;
let pendingFetch: Promise<LocalizedPrices | null> | null = null;

/** Fetch localized prices from our API route (which calls Paddle server-side).
 *  Module-level cache + dedup to handle concurrent mount across components. */
async function fetchLocalizedPrices(): Promise<LocalizedPrices | null> {
  if (cachedResult) return cachedResult;
  if (pendingFetch) return pendingFetch;

  pendingFetch = (async () => {
    try {
      const res = await fetch("/api/paddle/checkout?action=localized-prices");
      if (!res.ok) {
        console.warn("[useLocalizedPrices] API returned", res.status);
        return null;
      }
      const data = await res.json();
      const priceMap: Record<string, { formatted: string; currencyCode: string; amount: string }> = data.prices || {};
      const currencyCode: string = data.currencyCode || "EUR";

      // Map Paddle price IDs back to our plan/period structure
      const ids = allPriceIds();
      const result: LocalizedPrices = {
        pro: { monthly: null as unknown as LocalizedPrice, yearly: null as unknown as LocalizedPrice },
        premium: { monthly: null as unknown as LocalizedPrice, yearly: null as unknown as LocalizedPrice },
        currencyCode,
        loading: false,
      };

      for (const { plan, period, id } of ids) {
        const entry = priceMap[id];
        if (entry) {
          // Paddle returns amounts in lowest denomination (cents). Convert to decimal
          // for the `amount` field so yearly/monthly calculations work correctly.
          const rawAmount = entry.amount || "0";
          const decimalAmount = (parseFloat(rawAmount) / 100).toFixed(2);
          result[plan][period] = {
            formatted: entry.formatted,
            currencyCode: entry.currencyCode,
            amount: decimalAmount,
          };
        }
      }

      // Fill any missing entries with fallback
      for (const plan of ["pro", "premium"] as const) {
        for (const period of ["monthly", "yearly"] as const) {
          if (!result[plan][period]) {
            // TypeScript thinks it could be null — this is safe because we just set all 4
            const fallback = fallbackPrice(
              PADDLE_PRICES[plan][period].amount,
              PADDLE_PRICES[plan][period].currency,
            );
            result[plan][period] = fallback;
          }
        }
      }

      cachedResult = result;
      return result;
    } catch (e) {
      console.warn("[useLocalizedPrices] fetch failed:", e instanceof Error ? e.message : String(e));
      return null;
    } finally {
      pendingFetch = null;
    }
  })();

  return pendingFetch;
}

// ── Hook ──────────────────────────────────────────────────

export function useLocalizedPrices(): LocalizedPrices {
  const [prices, setPrices] = useState<LocalizedPrices>(
    cachedResult ?? { ...fallbackPrices(), loading: true },
  );
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;

    if (cachedResult) {
      setPrices(cachedResult);
      return;
    }

    fetchLocalizedPrices().then((result) => {
      if (mountedRef.current && result) {
        setPrices(result);
      } else if (mountedRef.current) {
        // Fetch returned null — mark loading as done with fallback
        setPrices((prev) => {
          if (prev.loading) return { ...fallbackPrices(), loading: false };
          return prev;
        });
      }
    });

    return () => { mountedRef.current = false; };
  }, []);

  return prices;
}
