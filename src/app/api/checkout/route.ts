import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

function getSessionId(req: NextRequest): string {
  const sessionId = req.headers.get("x-session-id");
  if (!sessionId) {
    throw new Error("Missing X-Session-ID header");
  }
  return sessionId;
}

export async function POST(req: NextRequest) {
  try {
    const sessionId = getSessionId(req);

    // Simulate standard checkout validation latency (larger: 800ms - 1500ms) to make it feel realistic
    const latency = Math.floor(Math.random() * 700) + 800;
    await new Promise((resolve) => setTimeout(resolve, latency));

    // Simulate occasional random failures (e.g. 5% chance of payment processing gateway failure)
    if (Math.random() < 0.05) {
      return NextResponse.json(
        { error: "Payment processor timeout. Please try again. Your items remain held in your cart." },
        { status: 504 }
      );
    }

    const order = db.checkout(sessionId);
    return NextResponse.json({ success: true, order });
  } catch (error: any) {
    // If holds expired or other issues, return 400 error
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
