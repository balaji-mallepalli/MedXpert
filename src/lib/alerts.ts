import "server-only";
import { createHash } from "node:crypto";
import { waitUntil } from "@vercel/functions";
import { Prisma } from "@/generated/prisma/client";
import { db } from "./db";
import { layout, sendEmail, type Message } from "./email";
import { isHarmless, summarizeError, type ErrorSummary } from "./error-summary";
import { attemptsSince, recordAttempt } from "./rate-limit";
import { fmt } from "./time";

/** One email per problem in this time. Repeats are counted and mentioned in the next one. */
const QUIET_MS = 3 * 3_600_000;
/** Gmail limits how much an account sends a day, and patients' emails come first. */
export const DAILY_LIMIT = 30;
/** How long to wait after an alert that couldn't be sent. */
const RETRY_MS = 5 * 60_000;
const DATABASE_PATIENCE_MS = 5_000;
const LOGS_URL = "https://vercel.com/d?to=%2F%5Bteam%5D%2F%5Bproject%5D%2Flogs";

/** inBrowser: it happened on someone's device, so the server logs know nothing about it. */
type Problem = { what: string; where?: string; inBrowser?: boolean; error: ErrorSummary };

/** Who gets alerts. Off during local development and previews unless ALERT_EMAIL is set. */
function recipient() {
  if (process.env.NEXT_PHASE === "phase-production-build") return null;
  if (process.env.ALERT_EMAIL) return process.env.ALERT_EMAIL;
  if (process.env.VERCEL_ENV !== "production") return null;
  return process.env.CONTACT_EMAIL || process.env.SMTP_USER || null;
}

/** For errors the site catches and handles. Logs them in full, and emails a version without private details. */
export function reportProblem(what: string, err: unknown) {
  console.error(`${what}:`, err);
  // Vercel may pause the server once the response is sent; this keeps it awake until the email is out.
  waitUntil(alertAbout({ what, err }));
}

/** For errors nothing caught, from src/instrumentation.ts. Next.js has already logged them. */
export function reportCrash(err: unknown, where: string) {
  const alert = alertAbout({ what: "A page or action crashed", err, where });
  waitUntil(alert);
  return alert;
}

/** Never throws: a failed alert mustn't cause another error. */
export async function alertAbout({ err, ...about }: Omit<Problem, "error"> & { err: unknown }) {
  const to = recipient();
  if (!to || isHarmless(err)) return;
  const problem: Problem = { ...about, error: summarizeError(err) };
  try {
    const key = fingerprint(problem);
    const claim = await claimAlert(key);
    if (!claim) return;
    try {
      await sendEmail(to, alertMessage(problem, claim.repeats));
    } catch (sendError) {
      await claim.retryLater();
      throw sendError;
    }
    // Counted only once sent, so a mail outage can't use up the day's alerts.
    await claim.sent();
  } catch (alertError) {
    console.error("Couldn't send an alert email:", alertError);
  }
}

export function fingerprint({ what, where, error }: Problem) {
  const parts = error.siteWide ? [error.code] : [what, where, error.name, error.code, error.detail];
  return createHash("sha256").update(JSON.stringify(parts)).digest("hex").slice(0, 32);
}

type Claim = { repeats: number; sent: () => Promise<unknown>; retryLater: () => Promise<unknown> };

/** Decides whether this error is the one that gets the email. Returns null if it was covered already. */
async function claimAlert(key: string): Promise<Claim | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      claimInDatabase(key),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("The database didn't answer")), DATABASE_PATIENCE_MS);
      }),
    ]);
  } catch {
    // The database may be what's broken, and that's when an alert matters most.
    return claimInMemory(key);
  } finally {
    clearTimeout(timer);
  }
}

async function claimInDatabase(key: string): Promise<Claim | null> {
  const now = new Date();
  const retryLater = () =>
    db.errorAlert.update({ where: { key }, data: { emailedAt: new Date(now.getTime() - QUIET_MS + RETRY_MS) } }).catch(() => {});
  let repeats = 0;
  try {
    await db.errorAlert.create({ data: { key, emailedAt: now } });
  } catch (err) {
    if (!(err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002")) throw err;
    const seen = await db.errorAlert.findUniqueOrThrow({ where: { key }, select: { repeats: true } });
    // Only one of several errors at the same moment can match this.
    const { count } = await db.errorAlert.updateMany({
      where: { key, emailedAt: { lte: new Date(now.getTime() - QUIET_MS) } },
      data: { emailedAt: now, repeats: 0 },
    });
    if (!count) {
      await db.errorAlert.update({ where: { key }, data: { repeats: { increment: 1 } } });
      return null;
    }
    repeats = seen.repeats;
  }
  if ((await attemptsSince("alert-email", 24 * 60)) >= DAILY_LIMIT) {
    console.error(`Alert not emailed: ${DAILY_LIMIT} were sent in the last 24 hours.`);
    await retryLater();
    return null;
  }
  return { repeats, retryLater, sent: () => recordAttempt("alert-email") };
}

/** Each running server keeps its own list, so an outage can bring a few emails instead of one. */
const sentFromHere = new Map<string, number>();
function claimInMemory(key: string): Claim | null {
  const now = Date.now();
  for (const [k, at] of sentFromHere) if (now - at >= QUIET_MS) sentFromHere.delete(k);
  if (sentFromHere.has(key) || sentFromHere.size >= 5) return null;
  sentFromHere.set(key, now);
  return {
    repeats: 0,
    sent: async () => {},
    retryLater: async () => sentFromHere.set(key, now - QUIET_MS + RETRY_MS),
  };
}

export function alertMessage({ what, where, inBrowser, error }: Problem, repeats: number): Message {
  const now = new Date();
  const kind = [error.name, error.code].filter(Boolean).join(", ");
  const known = error.detail || error.code || error.name !== "Error";
  const details: [string, string][] = [
    ["What", what],
    ...(where ? [["Where", where] as [string, string]] : []),
    ["When", `${fmt.date(now)}, ${fmt.time(now)}`],
    ...(error.meaning ? [["Likely cause", error.meaning] as [string, string]] : []),
    ["Error", error.detail ? `${kind}: ${error.detail}` : known ? kind : "Left out, as it may hold private details"],
    ...(error.digest ? [["Error code", error.digest] as [string, string]] : []),
    ...(error.frames.length ? [["In the code", error.frames.join(", ")] as [string, string]] : []),
    ...(repeats ? [["Since the last alert", `${repeats} more ${repeats === 1 ? "time" : "times"}`] as [string, string]] : []),
  ];
  return {
    subject: `MedXpert problem: ${error.siteWide && error.meaning ? error.meaning : what}${where && !error.siteWide ? ` (${where})` : ""}`,
    ...layout({
      name: "there",
      intro: "Something went wrong on the live site.",
      details,
      button: inBrowser ? undefined : { label: "Open the live logs", url: LOGS_URL },
      note: `${inBrowser ? "This happened on someone's device, so the logs won't show it. Opening the same page may bring it up." : "The logs have the full error, but only for about 30 minutes."} Private details are left out of this email. You'll get at most one email every ${QUIET_MS / 3_600_000} hours about the same problem.`,
    }),
  };
}
