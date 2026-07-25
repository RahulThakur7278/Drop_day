import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  try {
    const products = db.getProducts();
    // Simulate minor network latency of 150ms-300ms
    const latency = Math.floor(Math.random() * 150) + 150;
    await new Promise((resolve) => setTimeout(resolve, latency));

    // Simulate occasional random failures (e.g. 2% chance) to show error states
    if (Math.random() < 0.02) {
      return NextResponse.json(
        { error: "Internal Server Error. Please try again." },
        { status: 500 }
      );
    }

    return NextResponse.json({ products });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
