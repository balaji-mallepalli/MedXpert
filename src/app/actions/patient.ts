"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import type { ActionState } from "@/components/form";
import { reportProblem } from "@/lib/alerts";
import { VISIT_SELECT, emailBooked, emailCancelled, emailVisitCancelled } from "@/lib/appointment-emails";
import { requirePatient } from "@/lib/auth";
import { RECORD_TYPES } from "@/lib/constants";
import { db } from "@/lib/db";
import { passwordProblem } from "@/lib/password-check";
import { destroySession } from "@/lib/session";
import { getOpenSlots } from "@/lib/slots";
import { deleteFile, saveFile } from "@/lib/storage";
import { dateOnly, fmt, isISODate } from "@/lib/time";
import { fileProblem } from "@/lib/uploads";
import { bookingSchema, fieldErrors, patientProfileSchema } from "@/lib/validation";

export async function bookAppointment(_: ActionState, formData: FormData): Promise<ActionState> {
  const me = await requirePatient();
  if (!me.emailVerifiedAt) return { error: "Confirm your email before booking. Use the link we sent you." };
  const parsed = bookingSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "Choose a doctor and a time first." };
  const { doctorId, reason } = parsed.data;
  const startsAt = new Date(parsed.data.startsAt);

  // Re-derive the open slots on the server rather than trusting the client's choice.
  const { doctor, slots } = await getOpenSlots(doctorId, fmt.iso(startsAt));
  if (!doctor) return { error: "That doctor is no longer available." };
  if (!slots.some((s) => s.getTime() === startsAt.getTime()))
    return { error: "That time is no longer open. Pick another one." };

  const clash = await db.appointment.findFirst({
    where: { patientId: me.patientId, status: "SCHEDULED", startsAt },
    select: { id: true },
  });
  if (clash) return { error: "You already have an appointment at that time." };

  let appointmentId: string;
  try {
    const created = await db.$transaction(async (tx) => {
      // If the doctor is deleting their account right now, this waits, then finds it closed.
      const open = await tx.$queryRaw<unknown[]>`SELECT 1 FROM "Doctor" WHERE "id" = ${doctorId} AND "closedAt" IS NULL FOR KEY SHARE`;
      if (!open.length) return null;
      return tx.appointment.create({
        data: {
          patientId: me.patientId,
          doctorId,
          startsAt,
          endsAt: new Date(startsAt.getTime() + doctor.slotMinutes * 60_000),
          reason,
        },
        select: { id: true },
      });
    });
    if (!created) return { error: "That doctor is no longer available." };
    appointmentId = created.id;
  } catch (err) {
    // The partial unique index catches two people booking the same slot at once.
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002")
      return { error: "Someone booked that time a moment ago. Pick another one." };
    throw err;
  }

  after(() => emailBooked(appointmentId));
  revalidatePath("/patient", "layout");
  redirect("/patient/appointments?booked=1");
}

export async function cancelAppointment(formData: FormData) {
  const me = await requirePatient();
  const id = String(formData.get("appointmentId") ?? "");
  const { count } = await db.appointment.updateMany({
    where: { id, patientId: me.patientId, status: "SCHEDULED", startsAt: { gt: new Date() } },
    data: { status: "CANCELLED", cancelledAt: new Date() },
  });
  if (count) after(() => emailCancelled(id, "PATIENT"));
  revalidatePath("/patient", "layout");
}

export async function uploadRecord(_: ActionState, formData: FormData): Promise<ActionState> {
  const me = await requirePatient();
  const file = formData.get("file");
  const title = String(formData.get("title") ?? "").trim();
  const type = String(formData.get("type") ?? "");
  const recordDate = String(formData.get("recordDate") ?? "");
  const description = String(formData.get("description") ?? "").trim() || null;
  const values = { title, type, recordDate, description: description ?? "" };

  const errors: Record<string, string> = {};
  const problem = fileProblem(file);
  if (problem) errors.file = problem;
  if (title.length < 2 || title.length > 120) errors.title = "Give the record a short title";
  if (!(type in RECORD_TYPES)) errors.type = "Choose a type";
  if (!isISODate(recordDate) || new Date(recordDate) > new Date()) errors.recordDate = "Enter the date on the report";
  if (Object.keys(errors).length) return { fieldErrors: errors, values };

  const upload = file as File;
  let storageKey: string;
  try {
    storageKey = await saveFile(me.patientId, upload);
  } catch (err) {
    reportProblem("An uploaded file couldn't be saved", err);
    return { error: "We couldn't save the file. Try again in a few minutes.", values };
  }
  await db.medicalRecord.create({
    data: {
      patientId: me.patientId,
      uploadedById: me.id,
      type: type as keyof typeof RECORD_TYPES,
      title,
      description,
      recordDate: dateOnly(recordDate),
      storageKey,
      fileName: upload.name.slice(0, 200),
      mimeType: upload.type,
      sizeBytes: upload.size,
    },
  });
  revalidatePath("/patient", "layout");
  return { success: `“${title}” was added to your records.` };
}

export async function deleteRecord(formData: FormData) {
  const me = await requirePatient();
  const id = String(formData.get("recordId") ?? "");
  // Patients can remove what they uploaded; records added by a doctor stay.
  const record = await db.medicalRecord.findFirst({
    where: { id, patientId: me.patientId, uploadedById: me.id },
    select: { id: true, storageKey: true },
  });
  if (!record) return;
  await db.medicalRecord.delete({ where: { id: record.id } });
  await deleteFile(record.storageKey);
  revalidatePath("/patient", "layout");
}

export async function updatePatientProfile(_: ActionState, formData: FormData): Promise<ActionState> {
  const me = await requirePatient();
  const parsed = patientProfileSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const d = parsed.data;
  await db.user.update({
    where: { id: me.id },
    data: {
      name: d.name,
      phone: d.phone,
      patient: {
        update: {
          dateOfBirth: dateOnly(d.dateOfBirth),
          gender: d.gender,
          bloodGroup: d.bloodGroup,
          allergies: d.allergies,
          conditions: d.conditions,
        },
      },
    },
  });
  revalidatePath("/patient", "layout");
  return { success: "Profile saved." };
}

export async function deleteConversation(formData: FormData) {
  const me = await requirePatient();
  await db.aiConversation.deleteMany({ where: { id: String(formData.get("id") ?? ""), patientId: me.patientId } });
  revalidatePath("/patient/assistant");
  redirect("/patient/assistant");
}

/**
 * Deletes the patient's account and everything attached to it: profile,
 * appointments, prescriptions, reports and their files, AI chats, symptom
 * checks and the access log. Asks for the password again so a borrowed,
 * signed-in phone can't do it.
 */
export async function deletePatientAccount(_: ActionState, formData: FormData): Promise<ActionState> {
  const me = await requirePatient();
  const problem = await passwordProblem(me.id, String(formData.get("password") ?? ""));
  if (problem) return { fieldErrors: { password: problem } };

  const files = await db.medicalRecord.findMany({ where: { patientId: me.patientId }, select: { storageKey: true } });
  const upcoming = await db.appointment.findMany({
    where: { patientId: me.patientId, status: "SCHEDULED", startsAt: { gt: new Date() } },
    select: VISIT_SELECT,
  });
  // Database rows cascade from the user: patient, appointments, prescriptions, records, chats, logs, sessions.
  await db.user.delete({ where: { id: me.id } });
  // Files last: if one fails to delete, the account is still gone and nothing points at it.
  await Promise.all(
    files.map((f) =>
      deleteFile(f.storageKey).catch((e) => {
        console.error("Still in storage:", f.storageKey);
        reportProblem("A deleted account's file couldn't be removed from storage", e);
      }),
    ),
  );
  await destroySession();
  // Their visits are gone from the doctors' schedules, so say why.
  after(async () => {
    for (const visit of upcoming) await emailVisitCancelled(visit, "PATIENT");
  });
  redirect("/login?deleted=1");
}
