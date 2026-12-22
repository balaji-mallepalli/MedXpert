import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { findToken, tokenProblem, claimToken } from "@/lib/tokens";

/** The link in the confirmation email lands here, then moves on to a result page. */
export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token") ?? "";
  const row = await findToken(token);

  let status: "ok" | "expired" | "invalid" = "ok";
  if (row?.purpose === "VERIFY_EMAIL" && row.user.emailVerifiedAt) {
    // Already confirmed, for example because an email scanner opened the link first.
  } else {
    const problem = tokenProblem(row, "VERIFY_EMAIL");
    if (problem) status = problem === "expired" ? "expired" : "invalid";
    else if (await claimToken(token)) await db.user.update({ where: { id: row!.userId }, data: { emailVerifiedAt: new Date() } });
  }
  return NextResponse.redirect(new URL(`/email-confirmed?status=${status}`, request.url), 303);
}
