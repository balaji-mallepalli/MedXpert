"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import type { ActionState } from "@/components/form";
import { emailCancelled } from "@/lib/appointment-emails";
import { doctorCanSeePatient, requireDoctor } from "@/lib/auth";
import { RECORD_TYPES } from "@/lib/constants";
import { db } from "@/lib/db";
import { ALLOWED_TYPES, MAX_BYTES, saveFile } from "@/lib/storage";
import { dateOnly, isISODate, todayISO } from "@/lib/time";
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
  if (!(file instanceof File) || file.size === 0) errors.file = "Choose a file to upload";
  else if (!ALLOWED_TYPES[file.type]) errors.file = "Upload a PDF, JPG, PNG or WebP file";
  else if (file.size > MAX_BYTES) errors.file = "Files can be up to 4 MB";
  if (title.length < 2 || title.length > 120) errors.title = "Give the record a short title";
  if (!(type in RECORD_TYPES)) errors.type = "Choose a type";
  if (!isISODate(recordDate) || new Date(recordDate) > new Date()) errors.recordDate = "Enter the date on the report";
  if (Object.keys(errors).length) return { fieldErrors: errors, values };

  const upload = file as File;
  await db.medicalRecord.create({
    data: {
      patientId,
      uploadedById: me.id,
      type: type as keyof typeof RECORD_TYPES,
      title,
      description,
      recordDate: dateOnly(recordDate),
      storageKey: await saveFile(patientId, upload),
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
          slotMinutes: d.slotMinutes,
          acceptingNew: d.acceptingNew,
        },
      },
    },
  });
  revalidatePath("/doctor", "layout");
  return { success: "Saved. Patients see your new hours when they book." };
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
    where: { licenseNumber: parsed.data.licenseNumber, NOT: { id: me.doctorId } },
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
