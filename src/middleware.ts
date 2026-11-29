import { NextRequest, NextResponse } from "next/server";
import createIntlMiddleware from "next-intl/middleware";
import { routing } from "@/i18n/routing";
import { SESSION_COOKIE, verifySession } from "@/lib/session";
import { detectLocale, isBot } from "@/lib/locale-detect";
import { countryFromIp } from "@/lib/geoip";

const intlMiddleware = createIntlMiddleware(routing);

/** Protège /admin : sans session valide, redirection vers /admin/login. */
async function handleAdmin(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isLogin = pathname.startsWith("/admin/login");
  const session = await verifySession(request.cookies.get(SESSION_COOKIE)?.value);

  if (!session && !isLogin && pathname !== "/admin/logout") {
    const url = new URL("/admin/login", request.url);
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }
  if (session && isLogin) return NextResponse.redirect(new URL("/admin", request.url));
  return NextResponse.next();
}

/**
 * Première visite (aucun choix enregistré) : la langue est déduite du pays et du navigateur,
 * puis transmise à next-intl via l'en-tête Accept-Language. next-intl redirige alors
 * « / » vers « /en » ou « /ht » si besoin ; le choix manuel (cookie) prime toujours.
 */
function withDetectedLocale(request: NextRequest) {
  if (request.cookies.has("NEXT_LOCALE")) return request;
  const headers = new Headers(request.headers);
  if (isBot(request.headers.get("user-agent"))) {
    headers.set("accept-language", routing.defaultLocale);
  } else {
    const ip = request.headers.get("x-real-ip") || request.headers.get("x-forwarded-for")?.split(",")[0];
    const country = request.headers.get("cf-ipcountry") || request.headers.get("x-vercel-ip-country") || countryFromIp(ip);
    headers.set("accept-language", detectLocale({ country, acceptLanguage: request.headers.get("accept-language") }));
  }
  return new NextRequest(request, { headers });
}

export default async function middleware(request: NextRequest) {
  if (request.nextUrl.pathname.startsWith("/admin")) return handleAdmin(request);
  return intlMiddleware(withDetectedLocale(request));
}

export const config = {
  // Runtime Node.js : nécessaire pour lire la base de géolocalisation locale
  runtime: "nodejs",
  // Tout sauf l'API, les images envoyées, les fichiers internes de Next et les fichiers statiques
  matcher: ["/((?!api|uploads|_next|_vercel|.*\\..*).*)"],
};
