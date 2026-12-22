import "server-only";
import { headers } from "next/headers";
import { db } from "./db";

/**
 * Failed sign-ins are counted per email (stops guessing one account's password)
 * and per IP address (stops one machine trying many accounts). Counts live in
 * Postgres, so they hold across serverless instances without another service.
 */
export const LOGIN_WINDOW_MINUTES = 15;
export const LOGIN_LIMITS = { email: 5, ip: 30 } as const;

export function isLimited(emailFailures: number, ipFailures: number) {
  return emailFailures >= LOGIN_LIMITS.email || ipFailures >= LOGIN_LIMITS.ip;
}

/**
 * On Vercel the platform sets x-forwarded-for, so its first entry is the real
 * client. Behind another proxy, check that it overwrites the header instead of
 * appending to what the client sent.
 */
export async function clientIp() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

const keys = (email: string, ip: string) => ({ email: `email:${email}`, ip: `ip:${ip}` });

export async function tooManyFailedLogins(email: string, ip: string) {
  const k = keys(email, ip);
  const since = new Date(Date.now() - LOGIN_WINDOW_MINUTES * 60_000);
  const [byEmail, byIp] = await Promise.all([
    db.loginAttempt.count({ where: { key: k.email, createdAt: { gte: since } } }),
    db.loginAttempt.count({ where: { key: k.ip, createdAt: { gte: since } } }),
  ]);
  return isLimited(byEmail, byIp);
}

export async function recordFailedLogin(email: string, ip: string) {
  const k = keys(email, ip);
  await db.loginAttempt.createMany({ data: [{ key: k.email }, { key: k.ip }] });
  // Prune now and then so the table stays small without a scheduled job.
  if (Math.random() < 0.02) {
    await db.loginAttempt.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - 86_400_000) } } });
  }
}

export async function clearFailedLogins(email: string) {
  await db.loginAttempt.deleteMany({ where: { key: `email:${email}` } });
}

/** General-purpose counter for other abuse-prone forms, such as password resets. */
export async function attemptsSince(key: string, minutes: number) {
  return db.loginAttempt.count({ where: { key, createdAt: { gte: new Date(Date.now() - minutes * 60_000) } } });
}

export async function recordAttempt(key: string) {
  await db.loginAttempt.create({ data: { key } });
}
