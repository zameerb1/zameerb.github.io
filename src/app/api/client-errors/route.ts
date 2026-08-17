import { NextResponse, type NextRequest } from "next/server";

/**
 * Client error sink: lands in server logs (Vercel captures these on the
 * free tier). Body is size-capped; nothing is stored.
 */
export async function POST(request: NextRequest) {
  try {
    const text = (await request.text()).slice(0, 4000);
    const data = JSON.parse(text) as Record<string, unknown>;
    console.error("[client-error]", {
      message: data.message,
      url: data.url,
      context: data.context,
      stack: data.stack,
    });
  } catch {
    // Malformed report — drop it.
  }
  return NextResponse.json({ ok: true });
}
