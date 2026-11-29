import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    service: "NyayaAI web API proxy",
    configured: true,
    backend: process.env.API_PROXY_TARGET || process.env.NEXT_PUBLIC_BACKEND_URL
      ? "custom"
      : "production-proxy-relay",
    detail: "API routes are forwarded to the configured backend, with Vercel previews relayed through the stable production proxy.",
  });
}
