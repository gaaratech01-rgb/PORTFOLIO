import { NextResponse, type NextRequest } from "next/server";
import createIntlMiddleware from "next-intl/middleware";
import { routing } from "@/i18n/routing";
import { SESSION_COOKIE, verifySession } from "@/lib/session";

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

export default async function middleware(request: NextRequest) {
  if (request.nextUrl.pathname.startsWith("/admin")) return handleAdmin(request);
  return intlMiddleware(request);
}

export const config = {
  // Tout sauf l'API, les images envoyées, les fichiers internes de Next et les fichiers statiques
  matcher: ["/((?!api|uploads|_next|_vercel|.*\\..*).*)"],
};
