import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ path: string[] }> };

async function forward(request: NextRequest, context: RouteContext) {
  // Vercel Preview deployments may not inherit Production environment values.
  // Relay those requests through the stable production proxy, which has the
  // Render origin configured. An explicit origin always takes precedence.
  const target = (process.env.API_PROXY_TARGET || process.env.NEXT_PUBLIC_BACKEND_URL || "https://nyaya-ai-v2-r3zx.vercel.app").replace(/\/+$/, "");
  if (!target) {
    return NextResponse.json(
      { detail: "The FastAPI backend is not connected. Set API_PROXY_TARGET to the backend service URL, then redeploy." },
      { status: 503 },
    );
  }

  let upstreamUrl: URL;
  try {
    upstreamUrl = new URL(target);
    if (!["http:", "https:"].includes(upstreamUrl.protocol) || upstreamUrl.username || upstreamUrl.password) {
      throw new Error("Unsupported backend URL");
    }
  } catch {
    return NextResponse.json({ detail: "API_PROXY_TARGET must be a valid HTTP or HTTPS backend URL." }, { status: 503 });
  }

  const { path } = await context.params;
  upstreamUrl.pathname = `${upstreamUrl.pathname.replace(/\/+$/, "")}/api/${path.map(encodeURIComponent).join("/")}`;
  upstreamUrl.search = request.nextUrl.search;

  const headers = new Headers(request.headers);
  for (const name of ["connection", "content-length", "host", "keep-alive", "transfer-encoding", "upgrade"]) {
    headers.delete(name);
  }

  const hasBody = !["GET", "HEAD"].includes(request.method);
  const init: RequestInit & { duplex?: "half" } = {
    method: request.method,
    headers,
    cache: "no-store",
    redirect: "manual",
  };
  if (hasBody && request.body) {
    init.body = request.body;
    init.duplex = "half";
  }

  try {
    const upstream = await fetch(upstreamUrl, init);
    const responseHeaders = new Headers();
    for (const name of ["content-type", "content-disposition", "cache-control", "www-authenticate"]) {
      const value = upstream.headers.get(name);
      if (value) responseHeaders.set(name, value);
    }
    return new NextResponse(upstream.body, { status: upstream.status, headers: responseHeaders });
  } catch {
    return NextResponse.json({ detail: "The FastAPI backend could not be reached." }, { status: 502 });
  }
}

export const GET = forward;
export const POST = forward;
export const DELETE = forward;
