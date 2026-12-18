import { NextResponse } from "next/server";
import { destroySession } from "@/lib/session";

/**
 * Sign-out is a plain form POST (not a server action) so the browser does a
 * full page load afterwards. A client-side navigation would keep the previous
 * user's pages alive in memory, hidden but still in the DOM.
 */
export async function POST(request: Request) {
  await destroySession();
  return NextResponse.redirect(new URL("/login", request.url), 303);
}
