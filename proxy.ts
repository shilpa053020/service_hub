import { NextResponse, type NextRequest } from "next/server";

const SESSION_COOKIE_NAME = "sh_session";
const PROTECTED_PREFIXES = ["/dashboard", "/customer", "/provider", "/admin"];

/**
 * Optimistic Next.js 16 Proxy guard for protected route prefixes.
 * Full cryptographic session verification and RBAC enforcement run on the
 * server in every protected Server Component and API Route Handler.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  if (!isProtected) {
    return NextResponse.next();
  }

  const hasSessionCookie = Boolean(
    request.cookies.get(SESSION_COOKIE_NAME)?.value
  );

  if (!hasSessionCookie) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/customer/:path*",
    "/provider/:path*",
    "/admin/:path*",
  ],
};
