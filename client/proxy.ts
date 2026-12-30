import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const PUBLIC_ROUTES = ['/login'];
/** Opens for everyone, also when someone else is signed in on this phone */
const INVITE_ROUTE = '/invite';
const AUTH_COOKIE = 'vwms_token';

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === INVITE_ROUTE) return NextResponse.next();

  const token = request.cookies.get(AUTH_COOKIE)?.value;

  const isPublicRoute = PUBLIC_ROUTES.includes(pathname);

  // 1. If user is authenticated and tries to access the login page, redirect to dashboard
  if (token && isPublicRoute) {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  // 2. If user is NOT authenticated and tries to access private route, redirect to login
  if (!token && !isPublicRoute && pathname !== '/') {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
};
