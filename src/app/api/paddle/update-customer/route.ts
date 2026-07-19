// POST /api/paddle/update-customer
// Propagates billing info edited in Settings to the REAL Paddle customer record
// (not a disconnected local copy). Updates/creates the customer's name, email, and
// address, and stores tax id + billing snapshot in customData. The resolved Paddle
// customerId is persisted to the user's Firestore doc so checkout/renewal reuse it.
import { NextRequest, NextResponse } from "next/server";
import { getAuthFromRequest } from "@/lib/auth-guard";
import { getAdminDb, ensureAdmin } from "@/lib/firebase-admin";
import { getPaddleApiBase } from "@/lib/paddle";

// Full-name -> ISO 3166-1 alpha-2 for the app's realistic markets. Unmapped countries
// simply skip the address country (name/email/tax still propagate).
const COUNTRY_ISO: Record<string, string> = {
  "United States": "US", "United Kingdom": "GB", "Ireland": "IE", "Germany": "DE", "France": "FR",
  "Spain": "ES", "Portugal": "PT", "Italy": "IT", "Netherlands": "NL", "Belgium": "BE", "Luxembourg": "LU",
  "Switzerland": "CH", "Austria": "AT", "Sweden": "SE", "Norway": "NO", "Denmark": "DK", "Finland": "FI",
  "Poland": "PL", "Canada": "CA", "Australia": "AU", "New Zealand": "NZ", "India": "IN", "Singapore": "SG",
  "Hong Kong": "HK", "United Arab Emirates": "AE", "Japan": "JP", "Brazil": "BR", "Mexico": "MX",
  "South Africa": "ZA", "Nigeria": "NG",
};

const H = (key: string) => ({ Authorization: `Bearer ${key}`, "Content-Type": "application/json" });

export async function POST(request: NextRequest) {
  const user = await getAuthFromRequest(request);
  if (!user) return NextResponse.json({ error: "Authentication required" }, { status: 401 });

  const apiKey = process.env.PADDLE_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "Paddle not configured" }, { status: 503 });

  let body: { name?: string; email?: string; country?: string; city?: string; address?: string; taxNumber?: string; customerId?: string };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid body" }, { status: 400 }); }

  const base = getPaddleApiBase();
  const email = body.email || user.email || "";
  const name = (body.name || "").trim();

  await ensureAdmin();
  const db = getAdminDb();

  // 1. Resolve the Paddle customer id: request -> Firestore -> search by email.
  let customerId = body.customerId || "";
  try {
    if (!customerId && db) {
      const snap = await db.collection("users").doc(user.uid).get();
      customerId = snap.data()?.subscription?.paddleCustomerId || snap.data()?.paddleCustomerId || "";
    }
  } catch {}
  if (!customerId && email) {
    try {
      const r = await fetch(`${base}/customers?search=${encodeURIComponent(email)}`, { headers: H(apiKey) });
      if (r.ok) { const d = await r.json(); customerId = d.data?.[0]?.id || ""; }
    } catch {}
  }

  const customData = {
    billing_city: body.city || "", billing_address: body.address || "",
    billing_country: body.country || "", tax_identifier: body.taxNumber || "",
    updated_via: "settings", updated_at: new Date().toISOString(),
  };

  // 2. Create or update the customer (name/email + billing snapshot in customData).
  try {
    let res;
    if (customerId) {
      res = await fetch(`${base}/customers/${customerId}`, {
        method: "PATCH", headers: H(apiKey),
        body: JSON.stringify({ name: name || undefined, custom_data: customData }),
      });
    } else {
      if (!email) return NextResponse.json({ error: "No email to create customer" }, { status: 400 });
      res = await fetch(`${base}/customers`, {
        method: "POST", headers: H(apiKey),
        body: JSON.stringify({ email, name: name || undefined, custom_data: customData }),
      });
    }
    const data = await res.json();
    if (!res.ok) {
      return NextResponse.json({ error: data.error?.detail || data.error?.code || "Paddle customer update failed", paddle: data.error }, { status: 502 });
    }
    customerId = data.data?.id || customerId;

    // 3. Best-effort address (VAT region) when the country maps to an ISO code.
    const iso = body.country ? COUNTRY_ISO[body.country] : undefined;
    if (customerId && iso) {
      try {
        const listed = await fetch(`${base}/customers/${customerId}/addresses`, { headers: H(apiKey) });
        const existing = listed.ok ? (await listed.json()).data?.[0]?.id : null;
        const addrBody = JSON.stringify({ country_code: iso, city: body.city || undefined, first_line: body.address || undefined });
        if (existing) {
          await fetch(`${base}/customers/${customerId}/addresses/${existing}`, { method: "PATCH", headers: H(apiKey), body: addrBody });
        } else {
          await fetch(`${base}/customers/${customerId}/addresses`, { method: "POST", headers: H(apiKey), body: addrBody });
        }
      } catch { /* address is best-effort */ }
    }

    // 4. Persist the resolved customerId so checkout/renewal reuse this customer.
    if (db && customerId) {
      try {
        await db.collection("users").doc(user.uid).set(
          { paddleCustomerId: customerId, billingUpdatedAt: new Date().toISOString() },
          { merge: true }
        );
      } catch {}
    }

    return NextResponse.json({ success: true, customerId, addressSynced: !!iso });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Network error" }, { status: 500 });
  }
}
