import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    service: "NyayaAI web API proxy",
    configured: Boolean(process.env.API_PROXY_TARGET || process.env.NEXT_PUBLIC_BACKEND_URL),
    detail: "API routes are forwarded to the FastAPI backend when configured.",
  });
}
