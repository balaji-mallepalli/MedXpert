"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { ActionState } from "@/components/form";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { fieldErrors, rejectDoctorSchema } from "@/lib/validation";

export async function approveDoctor(formData: FormData) {
  const admin = await requireAdmin();
  const doctorId = String(formData.get("doctorId") ?? "");
  const doctor = await db.doctor.findUnique({ where: { id: doctorId }, select: { user: { select: { emailVerifiedAt: true } } } });
  // A doctor whose email we can't reach shouldn't be bookable.
  if (!doctor?.user.emailVerifiedAt) redirect(`/admin/doctors/${doctorId}`);
  await db.doctor.update({
    where: { id: doctorId },
    data: { verification: "APPROVED", verificationNote: null, reviewedAt: new Date(), reviewedById: admin.id },
  });
  revalidatePath("/admin", "layout");
  redirect("/admin?done=approved");
}

/** Also used to suspend an approved doctor: they disappear from search and can't be booked. */
export async function rejectDoctor(_: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const values = { note: String(formData.get("note") ?? "") };
  const parsed = rejectDoctorSchema.safeParse({ doctorId: formData.get("doctorId"), note: values.note });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error), values };
  await db.doctor.update({
    where: { id: parsed.data.doctorId },
    data: { verification: "REJECTED", verificationNote: parsed.data.note, reviewedAt: new Date(), reviewedById: admin.id },
  });
  revalidatePath("/admin", "layout");
  redirect("/admin?done=rejected");
}
