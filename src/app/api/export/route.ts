import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { clinicLine } from "@/lib/doctor-search";
import { fmt } from "@/lib/time";

/**
 * Everything MedXpert holds about the signed-in patient, as one JSON file
 * (their right to access under the DPDP Act). Report files themselves are
 * listed with a link; each opens from Records while signed in.
 */
export async function GET() {
  const user = await getCurrentUser();
  if (!user?.patient) return NextResponse.json({ error: "Sign in as a patient" }, { status: 401 });
  const patientId = user.patient.id;

  const [account, patient, appointments, prescriptions, records, symptomChecks, conversations, accessLog] = await Promise.all([
    db.user.findUniqueOrThrow({
      where: { id: user.id },
      select: { name: true, email: true, emailVerifiedAt: true, phone: true, createdAt: true, consentVersion: true, consentedAt: true, healthDataConsentAt: true },
    }),
    db.patient.findUniqueOrThrow({
      where: { id: patientId },
      select: { dateOfBirth: true, gender: true, bloodGroup: true, allergies: true, conditions: true },
    }),
    db.appointment.findMany({
      where: { patientId },
      orderBy: { startsAt: "asc" },
      select: {
        startsAt: true,
        endsAt: true,
        status: true,
        reason: true,
        doctorNotes: true,
        cancelledAt: true,
        doctor: {
          select: { specialization: true, clinicName: true, clinicAddress: true, city: true, user: { select: { name: true } } },
        },
      },
    }),
    db.prescription.findMany({
      where: { patientId },
      orderBy: { startDate: "asc" },
      select: {
        diagnosis: true,
        advice: true,
        startDate: true,
        endDate: true,
        createdAt: true,
        doctor: { select: { user: { select: { name: true } } } },
        items: {
          orderBy: { position: "asc" },
          select: {
            medication: true,
            strength: true,
            morning: true,
            afternoon: true,
            night: true,
            timing: true,
            durationDays: true,
            instructions: true,
          },
        },
      },
    }),
    db.medicalRecord.findMany({
      where: { patientId },
      orderBy: { recordDate: "asc" },
      select: {
        id: true,
        type: true,
        title: true,
        description: true,
        recordDate: true,
        fileName: true,
        mimeType: true,
        sizeBytes: true,
        createdAt: true,
        uploadedBy: { select: { name: true, role: true } },
      },
    }),
    db.symptomCheck.findMany({ where: { patientId }, orderBy: { createdAt: "asc" }, select: { input: true, result: true, urgency: true, createdAt: true } }),
    db.aiConversation.findMany({
      where: { patientId },
      orderBy: { createdAt: "asc" },
      select: { title: true, createdAt: true, messages: { orderBy: { createdAt: "asc" }, select: { role: true, content: true, createdAt: true } } },
    }),
    db.accessLog.findMany({ where: { patientId }, orderBy: { createdAt: "asc" }, select: { actorName: true, action: true, recordTitle: true, createdAt: true } }),
  ]);

  const data = {
    exportedAt: new Date().toISOString(),
    account,
    profile: { ...patient, dateOfBirth: patient.dateOfBirth.toISOString().slice(0, 10) },
    appointments: appointments.map(({ doctor, doctorNotes, ...a }) => ({
      ...a,
      doctor: `Dr. ${doctor.user.name}`,
      specialization: doctor.specialization,
      clinic: clinicLine(doctor) || null,
      // Matches the app: patients see a doctor's notes once the visit is completed.
      doctorNotes: a.status === "COMPLETED" ? doctorNotes : null,
    })),
    prescriptions: prescriptions.map(({ doctor, startDate, endDate, ...p }) => ({
      ...p,
      doctor: `Dr. ${doctor.user.name}`,
      startDate: startDate.toISOString().slice(0, 10),
      endDate: endDate.toISOString().slice(0, 10),
    })),
    records: records.map(({ id, uploadedBy, recordDate, ...r }) => ({
      ...r,
      recordDate: recordDate.toISOString().slice(0, 10),
      uploadedBy: uploadedBy.role === "DOCTOR" ? `Dr. ${uploadedBy.name}` : uploadedBy.name,
      file: `/api/files/${id}`,
    })),
    symptomChecks,
    assistantConversations: conversations,
    whoOpenedYourRecords: accessLog,
  };

  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="medxpert-data-${fmt.iso(new Date())}.json"`,
      "Cache-Control": "private, no-store",
    },
  });
}
