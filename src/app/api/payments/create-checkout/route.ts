// POST /api/payments/create-checkout
// Creates a Paddle checkout session and returns the checkout URL.

import { NextRequest, NextResponse } from "next/server";

const PADDLE_API_URL =
  process.env.NEXT_PUBLIC_PADDLE_ENVIRONMENT === "production"
    ? "https://api.paddle.com"
    : "https://sandbox-api.paddle.com";

interface CheckoutRequest {
  priceId: string;
  userId: string;
  email: string;
  successUrl?: string;
}

export async function POST(request: NextRequest) {
  try {
    const body: CheckoutRequest = await request.json();
    const { priceId, userId, email, successUrl } = body;

    if (!priceId || !userId || !email) {
      return NextResponse.json(
        { error: "Missing required fields: priceId, userId, email" },
        { status: 400 }
      );
    }

    const apiKey = process.env.PADDLE_API_KEY;
    if (!apiKey || apiKey === "YOUR_PADDLE_API_KEY") {
      // Return a simulated checkout URL for development
      const simUrl = `${
        process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
      }/app/subscription?simulated=true&plan=${priceId}`;
      return NextResponse.json({
        url: simUrl,
        simulated: true,
        message: "Paddle API key not configured — using simulated checkout",
      });
    }

    const response = await fetch(`${PADDLE_API_URL}/checkout`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        items: [{ price_id: priceId, quantity: 1 }],
        customer: { email },
        custom_data: { user_id: userId },
        success_url: successUrl || `${process.env.NEXT_PUBLIC_APP_URL}/app?checkout=success`,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Paddle checkout error:", errorText);
      return NextResponse.json(
        { error: "Failed to create checkout session" },
        { status: response.status }
      );
    }

    const data = await response.json();
    return NextResponse.json({ url: data.data?.checkout?.url || data.url });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Checkout creation failed";
    console.error("Paddle checkout error:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
