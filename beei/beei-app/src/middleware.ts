import { NextResponse, type NextRequest } from "next/server";

// Routes that require authentication
const PROTECTED_ROUTES = ["/dashboard"];

// Routes only accessible when NOT authenticated
const AUTH_ROUTES = ["/login", "/signup", "/forgot-password", "/reset-password"];

// Routes accessible with or without session (verify needs session but shouldn't redirect)
const SEMI_PUBLIC_ROUTES = ["/verify-email"];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Skip API routes and static files
  if (
    pathname.startsWith("/api") ||
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon") ||
    pathname.includes(".")
  ) {
    return NextResponse.next();
  }

  // Check for Appwrite session cookie
  // Appwrite stores sessions in a cookie named `a_session_<projectId>` or similar
  const cookies = request.cookies;
  const hasSession = Array.from(cookies.getAll()).some(
    (c) => c.name.startsWith("a_session_") || c.name === "a_session"
  );

  // Allow semi-public routes through without redirect
  const isSemiPublic = SEMI_PUBLIC_ROUTES.some((r) => pathname.startsWith(r));
  if (isSemiPublic) {
    return NextResponse.next();
  }

  // If user is on a protected route without a session → redirect to login
  const isProtectedRoute = PROTECTED_ROUTES.some((r) => pathname.startsWith(r));
  if (isProtectedRoute && !hasSession) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // If user is on an auth route WITH a session → redirect to dashboard
  const isAuthRoute = AUTH_ROUTES.some((r) => pathname.startsWith(r));
  if (isAuthRoute && hasSession) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all paths except:
     * - _next/static, _next/image
     * - favicon.ico, robots.txt, sitemap.xml
     */
    "/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml).*)",
  ],
};
