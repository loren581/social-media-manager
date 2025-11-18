import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(req: NextRequest) {
  const host = req.headers.get('host') || '';
  const url = req.nextUrl.clone();
  const pathname = url.pathname || '/';

  // Always allow Next internals, static assets, and API routes to pass through
  if (
    pathname.startsWith('/api') ||
    pathname.startsWith('/_next') ||
    pathname.startsWith('/static') ||
    pathname === '/favicon.ico' ||
    pathname.startsWith('/assets')
  ) {
    return NextResponse.next();
  }

  // Map dashboard subdomain to the dashboard namespace (pages router)
  if (host.startsWith('dashboard.')) {
    url.pathname = pathname === '/' ? '/dashboard/sign-in' : `/dashboard${pathname}`;
    return NextResponse.rewrite(url);
  }

  return NextResponse.next();
}
