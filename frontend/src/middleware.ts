import { NextRequest, NextResponse } from "next/server";

export function middleware(request: NextRequest): NextResponse {
  const url = request.nextUrl.clone();
  const hostname = request.headers.get("host") ?? "";

  // Strip port for local development (e.g. localhost:3000)
  const hostWithoutPort = hostname.split(":")[0];

  // Derive the subdomain by removing known apex domains.
  // Supports:
  //   - Production:  fleet.azuresail.com  → "fleet"
  //   - Staging:     fleet.staging.azuresail.com → "fleet"
  //   - Local dev:   fleet.localhost → "fleet"
  const apexDomains = [
    "azuresail.com",
    "staging.azuresail.com",
    "localhost",
  ];

  let subdomain: string | null = null;

  for (const apex of apexDomains) {
    if (
      hostWithoutPort !== apex &&
      hostWithoutPort.endsWith(`.${apex}`)
    ) {
      subdomain = hostWithoutPort.slice(0, hostWithoutPort.length - apex.length - 1);
      break;
    }
  }

  // ── api.* is handled upstream by Traefik — skip middleware ──────────────
  if (subdomain === "api") {
    return NextResponse.next();
  }

  // ── fleet.* → rewrite to /fleet/* ───────────────────────────────────────
  if (subdomain === "fleet") {
    // If the request is already under /fleet (e.g. dev proxy passthrough),
    // leave it untouched to avoid double-rewrites.
    if (!url.pathname.startsWith("/fleet")) {
      url.pathname = `/fleet${url.pathname === "/" ? "" : url.pathname}`;
    }
    return NextResponse.rewrite(url);
  }

  // ── booking.* → rewrite to /booking/* ───────────────────────────────────
  if (subdomain === "booking") {
    if (!url.pathname.startsWith("/booking")) {
      url.pathname = `/booking${url.pathname === "/" ? "" : url.pathname}`;
    }
    return NextResponse.rewrite(url);
  }

  // ── www.* or bare domain → main site (no rewrite needed) ────────────────
  // Optionally redirect www → apex in production.
  if (subdomain === "www") {
    const apexHost = hostname.replace(/^www\./, "");
    url.host = apexHost;
    return NextResponse.redirect(url, { status: 301 });
  }

  // Any other subdomain or the bare apex domain falls through to the main site.
  return NextResponse.next();
}

// ── Matcher ──────────────────────────────────────────────────────────────────
// Cover every route except Next.js internals and static assets so that the
// subdomain check runs on all real page and API route requests.
export const config = {
  matcher: [
    /*
     * Match all request paths EXCEPT:
     *   - _next/static  (static assets)
     *   - _next/image   (image optimisation)
     *   - favicon.ico, robots.txt, sitemap.xml (well-known files)
     *   - Public folder assets (png, jpg, svg, ico, webp, woff, woff2)
     */
    "/((?!_next/static|_next/image|favicon\\.ico|robots\\.txt|sitemap\\.xml|.*\\.(?:png|jpg|jpeg|gif|svg|ico|webp|woff|woff2|ttf|otf|eot|mp4|webm|pdf)).*)",
  ],
};