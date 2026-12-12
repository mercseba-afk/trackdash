import { isRacingStudioPreview, isRacingPreviewPage } from "@/lib/racing-studio"
import { type NextRequest, NextResponse } from "next/server"
import { speedChampionsCatalogLocale } from "@/lib/seo/catalog-paths"
import { updateSession } from "@/lib/supabase/proxy"
import { isCatalogOnlyPreview, isCatalogPreviewRequest } from "@/lib/catalog-preview"

// TrackDash now has a public discovery layer and a protected personal layer.
// Catalog/Product/Release, Price Intelligence and legal documents must be useful before signup;
// Collection, Wishlist, Scanner, Messages and account tools remain protected.
const SIGNED_OUT_AUTH_PATHS = ["/login", "/signup", "/forgot-password"]
const PUBLIC_CONTENT_PATHS = ["/", "/privacy", "/terms"]
const PUBLIC_CONTENT_PREFIXES = ["/guide", "/catalog", "/market", "/shop", "/hotwheels", "/speed-champions"]
const PUBLIC_LOCALE_COOKIE = "trackdash.locale"
const PUBLIC_LOCALE_MAX_AGE = 60 * 60 * 24 * 365

// Exact server-to-server endpoints with independent authorization. These are
// not browser session routes: signature-verified eBay deletion notifications,
// and protected market cron endpoints. Keep this allowlist narrow.
const SESSIONLESS_SERVER_PATHS = new Set([
  "/api/ebay/marketplace-account-deletion",
  "/api/cron/market-scan",
  "/api/cron/ebay-scan",
  "/api/cron/push-pilot",
])

function isSessionlessServerPath(pathname: string): boolean {
  return SESSIONLESS_SERVER_PATHS.has(pathname)
}

// Server-to-server, bootstrap, diagnostics and crawler discovery routes authenticate/guard
// themselves where required and must not depend on a browser Supabase session.
const UNGATED_PREFIXES = [
  "/api/dev",
  "/api/version",
  "/api/cron",
  "/api/telemetry",
  "/api/ebay/marketplace-account-deletion",
  "/api/internal/ebay-95467-microbatch",
  "/auth/callback",
  "/update-password",
  "/pwa-debug",
  "/manifest.webmanifest",
  "/robots.txt",
  "/sitemap.xml",
  "/sw.js",
  "/offline.html",
  "/brand-car-v5",
]

function matchesPrefix(pathname: string, prefix: string) {
  return pathname === prefix || pathname.startsWith(`${prefix}/`)
}

function publicSeoLocale(pathname: string): "it" | "en" | null {
  if (/^\/en\/(?:privacy|terms|find|how-it-works)$/.test(pathname)) return "en"
  if (/^\/(?:privacy|terms|find|how-it-works)$/.test(pathname)) return "it"

  const legoLocale = speedChampionsCatalogLocale(pathname)
  if (legoLocale) return legoLocale

  if (pathname === "/en" || matchesPrefix(pathname, "/en/catalog") || matchesPrefix(pathname, "/en/market") || matchesPrefix(pathname, "/en/shop") || matchesPrefix(pathname, "/en/guide")) return "en"

  if (
    pathname === "/" ||
    matchesPrefix(pathname, "/catalog") ||
    matchesPrefix(pathname, "/guide") ||
    matchesPrefix(pathname, "/speed-champions") ||
    matchesPrefix(pathname, "/shop") ||
    matchesPrefix(pathname, "/market")
  )
    return "it"

  return null
}

function safeInternalNext(value: string | null): string | null {
  if (!value || !value.startsWith("/") || value.startsWith("//") || /[\\\u0000-\u001f]/.test(value)) return null
  if (SIGNED_OUT_AUTH_PATHS.some((path) => matchesPrefix(value.split("?", 1)[0], path))) return null
  return value
}

function redirectWithSession(url: URL, sessionResponse: NextResponse) {
  const redirect = NextResponse.redirect(url)
  for (const cookie of sessionResponse.cookies.getAll()) redirect.cookies.set(cookie)
  return redirect
}

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl

  if (isRacingStudioPreview()) {
    if ((request.method !== "GET" && request.method !== "HEAD") || !isRacingPreviewPage(pathname)) {
      return new NextResponse("TrackDash preview route unavailable", { status: 404 })
    }
    request.cookies.set(PUBLIC_LOCALE_COOKIE, pathname === "/en" || pathname.startsWith("/en/") ? "en" : "it")
    const response = NextResponse.next({ request })
    response.headers.set("X-Robots-Tag", "noindex, nofollow")
    return response
  }

  if (isCatalogOnlyPreview()) {
    if (pathname === "/" && (request.method === "GET" || request.method === "HEAD")) {
      return NextResponse.redirect(new URL("/speed-champions/catalog", request.url))
    }
    if (!isCatalogPreviewRequest(pathname, request.method)) {
      return new NextResponse("Catalog preview only", { status: 404 })
    }
    const routeLocale = publicSeoLocale(pathname)
    if (routeLocale) request.cookies.set(PUBLIC_LOCALE_COOKIE, routeLocale)
    return NextResponse.next({ request })
  }

  // Defense in depth if routing/rewrite enters Proxy despite config.matcher.
  // The endpoints above verify their own secrets/signatures; no Supabase Auth
  // call, refresh-token cookie mutation or MFA check is needed here.
  if (isSessionlessServerPath(pathname)) return NextResponse.next({ request })

  const routeLocale = publicSeoLocale(pathname)

  // Public SEO routes bind locale to the URL before Server Components render.
  // This makes SSR HTML, <html lang> and client hydration agree on first paint.
  if (routeLocale) request.cookies.set(PUBLIC_LOCALE_COOKIE, routeLocale)

  const { response, user, aal } = await updateSession(request)
  if (routeLocale) {
    response.cookies.set(PUBLIC_LOCALE_COOKIE, routeLocale, {
      path: "/",
      maxAge: PUBLIC_LOCALE_MAX_AGE,
      sameSite: "lax",
    })
  }

  const isAuthPath = SIGNED_OUT_AUTH_PATHS.includes(pathname)
  const isPublicContent =
    routeLocale !== null ||
    PUBLIC_CONTENT_PATHS.includes(pathname) ||
    PUBLIC_CONTENT_PREFIXES.some((prefix) => matchesPrefix(pathname, prefix))
  const isUngated = UNGATED_PREFIXES.some((prefix) => pathname.startsWith(prefix))

  if (isUngated || isPublicContent) return response

  if (!user && !isAuthPath) {
    const url = request.nextUrl.clone()
    url.pathname = "/login"
    url.search = ""
    url.searchParams.set("next", `${pathname}${search}`)
    return redirectWithSession(url, response)
  }

  const needsMfa = Boolean(user && aal?.nextLevel === "aal2" && aal.currentLevel !== "aal2")

  if (needsMfa && pathname !== "/mfa") {
    const destination = isAuthPath
      ? (safeInternalNext(request.nextUrl.searchParams.get("next")) ?? "/dashboard")
      : `${pathname}${search}`
    const url = request.nextUrl.clone()
    url.pathname = "/mfa"
    url.search = ""
    url.searchParams.set("next", destination)
    return redirectWithSession(url, response)
  }

  if (user && isAuthPath) {
    const destination = safeInternalNext(request.nextUrl.searchParams.get("next")) ?? "/dashboard"
    return redirectWithSession(new URL(destination, request.url), response)
  }

  return response
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|pwa/mark/?$|api/ebay/marketplace-account-deletion/?$|api/cron/(?:market-scan|ebay-scan|push-pilot)/?$|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
}
