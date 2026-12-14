import { NextResponse, type NextRequest } from 'next/server';
const PROTECTED = ['/buyer', '/seller', '/admin', '/profile', '/settings'];
const SESSION_COOKIE = 'sa_at';

/**
 * Best-effort read of the `perms` claim from the access-token JWT for an edge
 * redirect. NOT a security check (the token isn't verified here) — the backend
 * rejects every /admin API call without the permission, and the admin layout
 * re-checks against the server-validated /me. This just avoids flashing the
 * admin UI to a non-admin. Returns null when the token can't be read, so a
 * decode hiccup never wrongly bounces a real admin.
 */
function readPerms(token?: string): string[] | null {
  if (!token) return null;
  try {
    const part = token.split('.')[1];
    if (!part) return null;
    const b64 = part.replace(/-/g, '+').replace(/_/g, '/');
    const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
    const json = JSON.parse(atob(padded));
    return Array.isArray(json.perms) ? (json.perms as string[]) : null;
  } catch {
    return null;
  }
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const token = req.cookies.get(SESSION_COOKIE)?.value;

  // Must be signed in for any protected area.
  if (PROTECTED.some((p) => pathname.startsWith(p)) && !token) {
    const url = req.nextUrl.clone();
    url.pathname = '/signin';
    url.searchParams.set('next', pathname);
    return NextResponse.redirect(url);
  }

  // Admin area additionally requires the admin permission.
  if (pathname.startsWith('/admin')) {
    const perms = readPerms(token);
    if (perms && !perms.includes('admin:dashboard')) {
      const url = req.nextUrl.clone();
      url.pathname = '/';
      return NextResponse.redirect(url);
    }
  }

  return NextResponse.next();
}
export const config = { matcher: ['/buyer/:path*', '/seller/:path*', '/admin/:path*', '/profile/:path*', '/settings/:path*'] };
