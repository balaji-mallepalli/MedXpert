import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { db } from "./db";
import { readSession } from "./session";

/**
 * Data access layer for the signed-in user. Every page, server action and
 * route handler goes through these helpers so authorization lives in one place.
 */
export const getCurrentUser = cache(async () => {
  const session = await readSession();
  if (!session) return null;
  return db.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      patient: { select: { id: true } },
      doctor: { select: { id: true } },
    },
  });
});

export type CurrentUser = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;

export function homeFor(role: "PATIENT" | "DOCTOR") {
  return role === "DOCTOR" ? "/doctor" : "/patient";
}

export async function requirePatient() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "PATIENT" || !user.patient) redirect(homeFor(user.role));
  return { ...user, patientId: user.patient.id };
}

export async function requireDoctor() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "DOCTOR" || !user.doctor) redirect(homeFor(user.role));
  return { ...user, doctorId: user.doctor.id };
}

/** A doctor may see a patient's chart once that patient has booked with them. */
export async function doctorCanSeePatient(doctorId: string, patientId: string) {
  const link = await db.appointment.findFirst({
    where: { doctorId, patientId },
    select: { id: true },
  });
  return Boolean(link);
}
