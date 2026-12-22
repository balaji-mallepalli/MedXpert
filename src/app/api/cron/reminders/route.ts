import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { sendReminders } from "@/lib/reminders";

const digest = (s: string) => createHash("sha256").update(s).digest();

/** Called once a day by Vercel (see vercel.json), which sends CRON_SECRET as a bearer token. */
export async function GET(request: Request) {
  const header = request.headers.get("authorization") ?? "";
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    console.error("CRON_SECRET isn't set, so no reminders were sent.");
    return NextResponse.json({ error: "Not set up" }, { status: 503 });
  }
  if (!timingSafeEqual(digest(header), digest(`Bearer ${secret}`)))
    return NextResponse.json({ error: "Not allowed" }, { status: 401 });

  const result = await sendReminders();
  return NextResponse.json(result, { status: result.failed ? 500 : 200 });
}
