import "server-only";
import { randomBytes } from "node:crypto";
import { db } from "./db";
import { appUrl, changeEmailMessage, resetPasswordMessage, sendEmail, verifyEmailMessage } from "./email";
import { hashToken } from "./session";

type Purpose = "VERIFY_EMAIL" | "RESET_PASSWORD" | "CHANGE_EMAIL";

/** Reset links are short-lived because they grant account access. */
export const TOKEN_MINUTES: Record<Purpose, number> = { VERIFY_EMAIL: 24 * 60, RESET_PASSWORD: 60, CHANGE_EMAIL: 60 };

export type TokenProblem = "invalid" | "used" | "expired" | null;

/** Why a stored token can't be used, or null if it can. */
export function tokenProblem(
  row: { purpose: Purpose; expiresAt: Date; usedAt: Date | null } | null,
  purpose: Purpose,
  now = new Date(),
): TokenProblem {
  if (!row || row.purpose !== purpose) return "invalid";
  if (row.usedAt) return "used";
  if (row.expiresAt <= now) return "expired";
  return null;
}

async function createToken(userId: string, purpose: Purpose, newEmail?: string) {
  const token = randomBytes(32).toString("base64url");
  await db.emailToken.create({
    data: { id: hashToken(token), userId, purpose, newEmail, expiresAt: new Date(Date.now() + TOKEN_MINUTES[purpose] * 60_000) },
  });
  return token;
}

export async function findToken(token: string) {
  if (!token || token.length > 200) return null;
  return db.emailToken.findUnique({
    where: { id: hashToken(token) },
    include: { user: { select: { id: true, email: true, name: true, emailVerifiedAt: true } } },
  });
}

/** Marks a token used. False if another request used it first. */
export async function claimToken(token: string, tx: Pick<typeof db, "emailToken"> = db) {
  const { count } = await tx.emailToken.updateMany({
    where: { id: hashToken(token), usedAt: null },
    data: { usedAt: new Date() },
  });
  return count === 1;
}

type Recipient = { id: string; email: string; name: string };

export async function sendVerificationEmail(user: Recipient) {
  const token = await createToken(user.id, "VERIFY_EMAIL");
  await sendEmail(user.email, verifyEmailMessage(user.name, `${appUrl()}/api/verify-email?token=${token}`));
}

export async function sendPasswordResetEmail(user: Recipient) {
  const token = await createToken(user.id, "RESET_PASSWORD");
  await sendEmail(user.email, resetPasswordMessage(user.name, `${appUrl()}/reset-password?token=${token}`));
}

/** Goes to the new address. Only the latest link works, so an earlier typo can't be confirmed later. */
export async function sendChangeEmail(user: Recipient, newEmail: string) {
  await db.emailToken.updateMany({ where: { userId: user.id, purpose: "CHANGE_EMAIL", usedAt: null }, data: { usedAt: new Date() } });
  const token = await createToken(user.id, "CHANGE_EMAIL", newEmail);
  await sendEmail(newEmail, changeEmailMessage(user.name, `${appUrl()}/change-email?token=${token}`));
}

/** How many links of this kind were sent to the user recently. */
export async function recentTokens(userId: string, purpose: Purpose, minutes: number) {
  return db.emailToken.count({
    where: { userId, purpose, createdAt: { gte: new Date(Date.now() - minutes * 60_000) } },
  });
}
