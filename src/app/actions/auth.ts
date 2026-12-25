"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { after } from "next/server";
import type { ActionState } from "@/components/form";
import { reportProblem } from "@/lib/alerts";
import { homeFor } from "@/lib/auth";
import { db } from "@/lib/db";
import { CONSENT_VERSION } from "@/lib/constants";
import { clearFailedLogins, clientIp, LOGIN_WINDOW_MINUTES, recordFailedLogin, tooManyFailedLogins } from "@/lib/rate-limit";
import { createSession } from "@/lib/session";
import { sendVerificationEmail } from "@/lib/tokens";
import { dateOnly } from "@/lib/time";
import { doctorSignupSchema, fieldErrors, loginSchema, patientSignupSchema } from "@/lib/validation";

// Compared against when the email doesn't exist, so response time doesn't reveal which emails are registered.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 12);

function formValues(formData: FormData, keys: string[]) {
  return Object.fromEntries(keys.map((k) => [k, String(formData.get(k) ?? "")]));
}

export async function login(_: ActionState, formData: FormData): Promise<ActionState> {
  const values = formValues(formData, ["email"]);
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error), values };

  const { email, password } = parsed.data;
  const ip = await clientIp();
  // Same message whether or not the account exists, so it doesn't reveal who is registered.
  if (await tooManyFailedLogins(email, ip))
    return { error: `Too many sign-in attempts. Wait ${LOGIN_WINDOW_MINUTES} minutes, then try again.`, values };

  const user = await db.user.findUnique({
    where: { email },
    select: { id: true, role: true, passwordHash: true },
  });
  const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok) {
    await recordFailedLogin(email, ip);
    return { error: "That email and password don't match an account.", values };
  }

  await clearFailedLogins(email);
  await createSession(user.id);
  const next = String(formData.get("next") ?? "");
  const allowed = next.startsWith(homeFor(user.role)) || next.startsWith("/change-email?");
  redirect(allowed ? next : homeFor(user.role));
}

export async function registerPatient(_: ActionState, formData: FormData): Promise<ActionState> {
  const values = formValues(formData, ["name", "email", "phone", "dateOfBirth", "gender", "acceptTerms", "healthConsent"]);
  const parsed = patientSignupSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error), values };
  const d = parsed.data;

  if (await db.user.findUnique({ where: { email: d.email }, select: { id: true } }))
    return { fieldErrors: { email: "An account with this email already exists. Sign in instead." }, values };

  const user = await db.user.create({
    data: {
      email: d.email,
      name: d.name,
      phone: d.phone,
      role: "PATIENT",
      passwordHash: await bcrypt.hash(d.password, 12),
      consentVersion: CONSENT_VERSION,
      consentedAt: new Date(),
      healthDataConsentAt: new Date(),
      patient: { create: { dateOfBirth: dateOnly(d.dateOfBirth), gender: d.gender } },
    },
    select: { id: true, email: true, name: true },
  });
  await createSession(user.id);
  after(() => sendVerificationEmail(user).catch((err) => reportProblem("An email confirmation link failed to send", err)));
  redirect("/patient");
}

export async function registerDoctor(_: ActionState, formData: FormData): Promise<ActionState> {
  const values = formValues(formData, [
    "name",
    "email",
    "phone",
    "specialization",
    "licenseNumber",
    "registrationCouncil",
    "registrationYear",
    "experienceYears",
    "clinicName",
    "clinicAddress",
    "city",
    "acceptTerms",
  ]);
  const parsed = doctorSignupSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error), values };
  const d = parsed.data;

  if (await db.user.findUnique({ where: { email: d.email }, select: { id: true } }))
    return { fieldErrors: { email: "An account with this email already exists. Sign in instead." }, values };
  if (await db.doctor.findFirst({ where: { licenseNumber: d.licenseNumber, closedAt: null }, select: { id: true } }))
    return { fieldErrors: { licenseNumber: "This registration number is already linked to an account." }, values };

  const user = await db.user.create({
    data: {
      email: d.email,
      name: d.name,
      phone: d.phone,
      role: "DOCTOR",
      passwordHash: await bcrypt.hash(d.password, 12),
      consentVersion: CONSENT_VERSION,
      consentedAt: new Date(),
      // Starts PENDING: patients can't find or book this doctor until an admin approves.
      doctor: {
        create: {
          specialization: d.specialization,
          licenseNumber: d.licenseNumber,
          registrationCouncil: d.registrationCouncil,
          registrationYear: d.registrationYear,
          experienceYears: d.experienceYears,
          clinicName: d.clinicName,
          clinicAddress: d.clinicAddress,
          city: d.city,
        },
      },
    },
    select: { id: true, email: true, name: true },
  });
  await createSession(user.id);
  after(() => sendVerificationEmail(user).catch((err) => reportProblem("An email confirmation link failed to send", err)));
  redirect("/doctor/profile?welcome=1");
}
