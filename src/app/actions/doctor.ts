"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import type { ActionState } from "@/components/form";
import { reportProblem } from "@/lib/alerts";
import { emailCancelled, emailDoctorLeft } from "@/lib/appointment-emails";
import { doctorCanSeePatient, requireDoctor } from "@/lib/auth";
import { closeDoctorAccount } from "@/lib/close-doctor";
import { RECORD_TYPES } from "@/lib/constants";
import { db } from "@/lib/db";
import { passwordProblem } from "@/lib/password-check";
import { destroySession } from "@/lib/session";
import { saveFile } from "@/lib/storage";
import { addDays, clinicInstant, dateOnly, duringBreak, fmt, isISODate, todayISO } from "@/lib/time";
import { fileProblem } from "@/lib/uploads";
import { doctorProfileSchema, fieldErrors, prescriptionSchema, registrationSchema } from "@/lib/validation";

export async function updateAppointmentStatus(formData: FormData) {
  const me = await requireDoctor();
  const id = String(formData.get("appointmentId") ?? "");
  const status = String(formData.get("status") ?? "");
  const now = new Date();

  if (status === "COMPLETED" || status === "NO_SHOW") {
    // Only once the visit has started.
    await db.appointment.updateMany({
      where: { id, doctorId: me.doctorId, status: { in: ["SCHEDULED", "COMPLETED", "NO_SHOW"] }, startsAt: { lte: now } },
      data: { status },
    });
  } else if (status === "CANCELLED") {
    const { count } = await db.appointment.updateMany({
      where: { id, doctorId: me.doctorId, status: "SCHEDULED", startsAt: { gt: now } },
      data: { status: "CANCELLED", cancelledAt: now },
    });
    if (count) after(() => emailCancelled(id, "DOCTOR"));
  }
  revalidatePath("/doctor", "layout");
}

export async function saveVisitNotes(_: ActionState, formData: FormData): Promise<ActionState> {
  const me = await requireDoctor();
  const id = String(formData.get("appointmentId") ?? "");
  const notes = String(formData.get("doctorNotes") ?? "").trim().slice(0, 2000) || null;
  const { count } = await db.appointment.updateMany({ where: { id, doctorId: me.doctorId }, data: { doctorNotes: notes } });
  if (!count) return { error: "That appointment wasn't found." };
  revalidatePath("/doctor", "layout");
  return { success: "Notes saved. The patient sees them once the visit is marked completed." };
}

export async function createPrescription(_: ActionState, formData: FormData): Promise<ActionState> {
  const me = await requireDoctor();
  let payload: unknown;
  try {
    payload = JSON.parse(String(formData.get("payload") ?? ""));
  } catch {
    return { error: "The form couldn't be read. Reload the page and try again." };
  }
  const parsed = prescriptionSchema.safeParse(payload);
  if (!parsed.success) return { error: "Check the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };
  const d = parsed.data;

  if (!(await doctorCanSeePatient(me.doctorId, d.patientId))) return { error: "You can only prescribe for your own patients." };
  if (d.appointmentId) {
    const appt = await db.appointment.findFirst({
      where: { id: d.appointmentId, doctorId: me.doctorId, patientId: d.patientId },
      select: { id: true },
    });
    if (!appt) return { error: "That appointment doesn't belong to this patient." };
  }

  const start = dateOnly(todayISO());
  const longest = Math.max(...d.items.map((i) => i.durationDays));
  await db.prescription.create({
    data: {
      patientId: d.patientId,
      doctorId: me.doctorId,
      appointmentId: d.appointmentId,
      diagnosis: d.diagnosis,
      advice: d.advice,
      startDate: start,
      endDate: new Date(start.getTime() + (longest - 1) * 86_400_000),
      items: { create: d.items.map((item, position) => ({ ...item, position })) },
    },
  });
  revalidatePath("/doctor", "layout");
  revalidatePath("/patient", "layout");
  return { success: "Prescription saved. The patient can see it now." };
}

export async function uploadRecordForPatient(_: ActionState, formData: FormData): Promise<ActionState> {
  const me = await requireDoctor();
  const patientId = String(formData.get("patientId") ?? "");
  if (!(await doctorCanSeePatient(me.doctorId, patientId))) return { error: "You can only add records for your own patients." };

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
    storageKey = await saveFile(patientId, upload);
  } catch (err) {
    reportProblem("An uploaded file couldn't be saved", err);
    return { error: "We couldn't save the file. Try again in a few minutes.", values };
  }
  await db.medicalRecord.create({
    data: {
      patientId,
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
  revalidatePath("/doctor", "layout");
  return { success: `“${title}” was added to the patient's records.` };
}

export async function updateDoctorProfile(_: ActionState, formData: FormData): Promise<ActionState> {
  const me = await requireDoctor();
  const parsed = doctorProfileSchema.safeParse({
    ...Object.fromEntries(formData),
    workDays: formData.getAll("workDays"),
    acceptingNew: formData.get("acceptingNew") === "on",
  });
  if (!parsed.success) return { error: "Check the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };
  const d = parsed.data;
  const before = await db.doctor.findUniqueOrThrow({
    where: { id: me.doctorId },
    select: { breakStart: true, breakEnd: true },
  });
  await db.user.update({
    where: { id: me.id },
    data: {
      name: d.name,
      phone: d.phone,
      doctor: {
        update: {
          specialization: d.specialization,
          experienceYears: d.experienceYears,
          bio: d.bio,
          clinicName: d.clinicName,
          clinicAddress: d.clinicAddress,
          city: d.city,
          consultationFee: d.consultationFee,
          workDays: [...new Set(d.workDays)].sort(),
          workStart: d.workStart,
          workEnd: d.workEnd,
          breakStart: d.breakStart,
          breakEnd: d.breakEnd,
          slotMinutes: d.slotMinutes,
          acceptingNew: d.acceptingNew,
        },
      },
    },
  });
  revalidatePath("/doctor", "layout");
  const saved = "Saved. Patients see your new hours when they book.";
  if (!d.breakStart || (d.breakStart === before.breakStart && d.breakEnd === before.breakEnd)) return { success: saved };

  const upcoming = await db.appointment.findMany({
    where: { doctorId: me.doctorId, status: "SCHEDULED", startsAt: { gt: new Date() } },
    select: { startsAt: true, endsAt: true },
  });
  const clashes = upcoming.filter((v) => duringBreak(d, v)).length;
  if (!clashes) return { success: saved };
  return {
    success: `${saved} ${clashes === 1 ? "1 visit is" : `${clashes} visits are`} already booked during your break and will stay booked. To cancel, go to Appointments.`,
  };
}

/**
 * Blocks a range of dates. If visits are booked in it, the form comes back with
 * the list, and nothing is saved until the doctor says what to do with them.
 */
export async function addTimeOff(_: ActionState, formData: FormData): Promise<ActionState> {
  const me = await requireDoctor();
  const from = String(formData.get("from") ?? "");
  const to = String(formData.get("to") ?? "") || from;
  const values = { from, to: String(formData.get("to") ?? "") };
  const today = todayISO();

  const errors: Record<string, string> = {};
  if (!isISODate(from)) errors.from = "Choose a date";
  else if (from < today) errors.from = "This date has passed";
  if (!isISODate(to)) {
    if (!errors.from) errors.to = "Choose a date";
  } else if (to < from) errors.to = "The last day must be on or after the first";
  else if (to > addDays(today, 366)) errors.to = "Choose dates within the next year";
  if (Object.keys(errors).length) return { fieldErrors: errors, values };

  const range = { startDate: dateOnly(from), endDate: dateOnly(to) };
  const covered = await db.timeOff.count({
    where: { doctorId: me.doctorId, startDate: { lte: range.startDate }, endDate: { gte: range.endDate } },
  });
  if (covered) return { error: "You already have that time off.", values };

  const inRange = {
    doctorId: me.doctorId,
    status: "SCHEDULED" as const,
    startsAt: { gt: new Date(), gte: clinicInstant(from, "00:00"), lt: clinicInstant(addDays(to, 1), "00:00") },
  };
  const booked = await db.appointment.findMany({
    where: inRange,
    orderBy: { startsAt: "asc" },
    select: { id: true, startsAt: true, patient: { select: { user: { select: { name: true } } } } },
  });
  const visits = booked.map((v) => ({
    id: v.id,
    label: `${fmt.day(v.startsAt)}, ${fmt.time(v.startsAt)}: ${v.patient.user.name}`,
  }));
  const choice = formData.get("booked");
  const seen = formData.getAll("visitId");
  // Ask again if someone booked while the doctor was deciding.
  if (visits.some((v) => !seen.includes(v.id))) return { visits, values };
  if (visits.length && choice !== "cancel" && choice !== "keep")
    return { visits, values, fieldErrors: { booked: "Choose what happens to these visits" } };

  const cancelled = await db.$transaction(async (tx) => {
    await tx.timeOff.create({ data: { doctorId: me.doctorId, ...range } });
    if (!visits.length || choice !== "cancel") return [];
    return tx.appointment.updateManyAndReturn({
      where: { ...inRange, id: { in: visits.map((v) => v.id) } },
      data: { status: "CANCELLED", cancelledAt: new Date() },
      select: { id: true },
    });
  });
  if (cancelled.length)
    after(async () => {
      // One at a time: Gmail refuses many connections at once.
      for (const { id } of cancelled) await emailCancelled(id, "DOCTOR");
    });
  revalidatePath("/doctor", "layout");
  const n = cancelled.length;
  return {
    success: `Days off added.${n ? ` ${n === 1 ? "1 visit was cancelled, and the patient is" : `${n} visits were cancelled, and the patients are`} being emailed.` : ""}`,
  };
}

export async function removeTimeOff(formData: FormData) {
  const me = await requireDoctor();
  await db.timeOff.deleteMany({ where: { id: String(formData.get("id") ?? ""), doctorId: me.doctorId } });
  revalidatePath("/doctor", "layout");
}

/** Correct registration details after a rejection (or before review). Sends the profile back for review. */
export async function updateRegistration(_: ActionState, formData: FormData): Promise<ActionState> {
  const me = await requireDoctor();
  const values = Object.fromEntries(
    ["licenseNumber", "registrationCouncil", "registrationYear"].map((k) => [k, String(formData.get(k) ?? "")]),
  );
  if (me.verification === "APPROVED")
    return { error: "Your registration is already verified. Contact support to change it.", values };

  const parsed = registrationSchema.safeParse(values);
  if (!parsed.success) return { error: "Check the highlighted fields.", fieldErrors: fieldErrors(parsed.error), values };
  const taken = await db.doctor.findFirst({
    where: { licenseNumber: parsed.data.licenseNumber, closedAt: null, NOT: { id: me.doctorId } },
    select: { id: true },
  });
  if (taken) return { fieldErrors: { licenseNumber: "This registration number is already linked to another account." }, values };

  await db.doctor.update({
    where: { id: me.doctorId },
    data: {
      ...parsed.data,
      verification: "PENDING",
      verificationNote: null,
      submittedAt: new Date(),
      reviewedAt: null,
      reviewedById: null,
    },
  });
  revalidatePath("/doctor", "layout");
  return { success: "Sent for review. We'll check your registration again.", values };
}

export async function deleteDoctorAccount(_: ActionState, formData: FormData): Promise<ActionState> {
  const me = await requireDoctor();
  const problem = await passwordProblem(me.id, String(formData.get("password") ?? ""));
  if (problem) return { fieldErrors: { password: problem } };

  const cancelled = await closeDoctorAccount(me.id, me.doctorId);
  await destroySession();
  after(() => emailDoctorLeft(cancelled));
  redirect("/login?closed=1");
}
