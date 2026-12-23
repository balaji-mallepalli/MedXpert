import { z } from "zod";
import { alertAbout } from "@/lib/alerts";
import { analyticsAddress } from "@/lib/analytics-address";
import { getCurrentUser } from "@/lib/auth";
import { attemptsSince, recordAttempt } from "@/lib/rate-limit";

/** Kept well under the overall daily limit, so made-up reports can't silence real alerts. */
const DAILY_REPORTS = 10;
const bodySchema = z.object({ page: z.string().max(300), name: z.string().max(60), message: z.string().max(300) });

/** A page that crashed in someone's browser, sent by src/app/error.tsx. Signed-in people only. */
export async function POST(request: Request) {
  const done = new Response(null, { status: 204 });
  if (!(await getCurrentUser())) return done;
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return done;
  if ((await attemptsSince("browser-error", 24 * 60)) >= DAILY_REPORTS) return done;
  await recordAttempt("browser-error");
  const { page, name, message } = parsed.data;
  const address = analyticsAddress(`https://site${page.startsWith("/") ? page : "/"}`);
  await alertAbout({
    what: "A page crashed in someone's browser",
    inBrowser: true,
    where: address ? new URL(address).pathname.replaceAll("%5B", "[").replaceAll("%5D", "]") : undefined,
    err: { name, message },
  });
  return done;
}
