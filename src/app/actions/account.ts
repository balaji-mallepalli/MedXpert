"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { after } from "next/server";
import type { ActionState } from "@/components/form";
import { reportProblem } from "@/lib/alerts";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { attemptsSince, clearFailedLogins, clientIp, recordAttempt } from "@/lib/rate-limit";
import { findToken, recentTokens, sendPasswordResetEmail, sendVerificationEmail, tokenProblem, claimToken } from "@/lib/tokens";
import { fieldErrors, forgotPasswordSchema, resetPasswordSchema } from "@/lib/validation";

const LINK_EXPIRED = "This link has expired or was already used. Ask for a new one below.";

export async function requestPasswordReset(_: ActionState, formData: FormData): Promise<ActionState> {
  const values = { email: String(formData.get("email") ?? "") };
  const parsed = forgotPasswordSchema.safeParse(values);
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error), values };

  const ipKey = `reset-ip:${await clientIp()}`;
  if ((await attemptsSince(ipKey, 15)) >= 10)
    return { error: "Too many requests from this network. Wait 15 minutes, then try again.", values };
  await recordAttempt(ipKey);

  const { email } = parsed.data;
  // Looked up and sent after the response, so neither the wording nor the
  // timing reveals whether an account uses this email.
  after(async () => {
    try {
      const user = await db.user.findUnique({ where: { email }, select: { id: true, email: true, name: true } });
      if (!user) return console.info("Password reset not sent: no account uses that email.");
      // Stops someone flooding a mailbox.
      if ((await recentTokens(user.id, "RESET_PASSWORD", 15)) >= 3)
        return console.info("Password reset not sent: this account already had 3 in 15 minutes.");
      await sendPasswordResetEmail(user);
    } catch (err) {
      reportProblem("A password reset email failed", err);
    }
  });
  return {
    success: "If an account uses that email, we've sent it a link to choose a new password. The link works for 1 hour.",
    values,
  };
}

export async function resetPassword(_: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = resetPasswordSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const { token, password } = parsed.data;

  const row = await findToken(token);
  if (tokenProblem(row, "RESET_PASSWORD") || !row) return { error: LINK_EXPIRED };
  const passwordHash = await bcrypt.hash(password, 12);
  if (!(await claimToken(token))) return { error: LINK_EXPIRED };

  const { user } = row;
  await db.$transaction([
    // Opening the emailed link proves they own the address.
    db.user.update({ where: { id: user.id }, data: { passwordHash, emailVerifiedAt: user.emailVerifiedAt ?? new Date() } }),
    // Any other reset links stop working, and every device is signed out.
    db.emailToken.updateMany({
      where: { userId: user.id, purpose: "RESET_PASSWORD", usedAt: null },
      data: { usedAt: new Date() },
    }),
    db.session.deleteMany({ where: { userId: user.id } }),
  ]);
  await clearFailedLogins(user.email);
  redirect("/login?reset=1");
}

export async function resendVerification(): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.emailVerifiedAt) return { success: "Your email is already confirmed." };
  if ((await recentTokens(user.id, "VERIFY_EMAIL", 1)) > 0)
    return { error: "We just sent one. Check your inbox and spam folder, or try again in a minute." };
  if ((await recentTokens(user.id, "VERIFY_EMAIL", 60)) >= 5)
    return { error: "We've sent several already. Wait an hour, then try again." };
  try {
    await sendVerificationEmail(user);
  } catch (err) {
    reportProblem("An email confirmation link failed to send", err);
    return { error: "We couldn't send the email just now. Try again in a few minutes." };
  }
  return { success: `Sent to ${user.email}. If it isn't in your inbox, check your spam folder.` };
}
