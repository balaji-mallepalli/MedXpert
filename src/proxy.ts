import { NextResponse, type NextRequest } from "next/server";

/**
 * Optimistic check only: no session cookie means "not signed in", so send the
 * visitor to sign in before rendering. Real authorization happens in
 * src/lib/auth.ts on every page, action and route handler.
 */
export function proxy(request: NextRequest) {
  if (!request.cookies.has("mx_session")) {
    const url = new URL("/login", request.url);
    url.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/patient/:path*", "/doctor/:path*", "/admin/:path*"],
};
