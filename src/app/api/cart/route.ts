import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

// Helper to get session ID from header
function getSessionId(req: NextRequest): string {
  const sessionId = req.headers.get("x-session-id");
  if (!sessionId) {
    throw new Error("Missing X-Session-ID header");
  }
  return sessionId;
}

export async function GET(req: NextRequest) {
  try {
    const sessionId = getSessionId(req);
    const holds = db.getHolds(sessionId);

    // Simulate minor network latency of 150ms-300ms
    const latency = Math.floor(Math.random() * 150) + 150;
    await new Promise((resolve) => setTimeout(resolve, latency));

    return NextResponse.json({ holds });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const sessionId = getSessionId(req);
    const body = await req.json();
    const { productId, quantity = 1 } = body;

    if (!productId) {
      return NextResponse.json({ error: "Missing productId in request body" }, { status: 400 });
    }

    // Simulate minor network latency
    const latency = Math.floor(Math.random() * 150) + 150;
    await new Promise((resolve) => setTimeout(resolve, latency));

    // Simulate occasional random failures (e.g. 5% chance of failing to lock hold due to high traffic)
    if (Math.random() < 0.05) {
      return NextResponse.json(
        { error: "Server under heavy load. The stock hold reservation failed. Please retry." },
        { status: 503 }
      );
    }

    const hold = db.holdProduct(productId, quantity, sessionId);
    return NextResponse.json({ hold });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const sessionId = getSessionId(req);
    const { searchParams } = new URL(req.url);
    const holdId = searchParams.get("holdId");

    if (!holdId) {
      return NextResponse.json({ error: "Missing holdId parameter" }, { status: 400 });
    }

    // Simulate minor network latency
    const latency = Math.floor(Math.random() * 100) + 100;
    await new Promise((resolve) => setTimeout(resolve, latency));

    db.releaseHold(holdId, sessionId);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
