import "server-only";
import bcrypt from "bcryptjs";
import { db } from "./db";
import { attemptsSince, recordAttempt } from "./rate-limit";

/**
 * Asks a signed-in person for their password again before something serious,
 * so a borrowed, signed-in phone can't do it. Returns what's wrong, or null.
 */
export async function passwordProblem(userId: string, password: string) {
  const key = `password:${userId}`;
  if ((await attemptsSince(key, 15)) >= 5) return "Too many wrong passwords. Wait 15 minutes, then try again.";
  const { passwordHash } = await db.user.findUniqueOrThrow({ where: { id: userId }, select: { passwordHash: true } });
  if (password && (await bcrypt.compare(password, passwordHash))) return null;
  if (password) await recordAttempt(key);
  return "That password isn't right";
}
