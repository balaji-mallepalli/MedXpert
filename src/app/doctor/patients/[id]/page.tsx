import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { after } from "next/server";
import { Suspense } from "react";
import { uploadRecordForPatient } from "@/app/actions/doctor";
import { Alert } from "@/components/icons";
import { EmptyState, SectionHeading, Skeleton, StatusPill } from "@/components/medical";
import { PrescriptionCard } from "@/components/prescription-card";
import { RecordList } from "@/components/record-list";
import { RecordUpload } from "@/components/record-upload";
import { doctorCanSeePatient, requireDoctor } from "@/lib/auth";
import { logAccess } from "@/lib/access-log";
import { db } from "@/lib/db";
import { ageFrom, dateOnly, fmt, todayISO } from "@/lib/time";
import { PrescriptionForm } from "./prescription-form";
import { VisitNotes } from "./visit-notes";

export const metadata: Metadata = { title: "Patient chart" };

export default function ChartPage(props: PageProps<"/doctor/patients/[id]">) {
  return (
    <Suspense fallback={<Skeleton className="h-[40rem]" />}>
      <Chart {...props} />
    </Suspense>
  );
}

async function Chart({ params, searchParams }: PageProps<"/doctor/patients/[id]">) {
  const me = await requireDoctor();
  const { id } = await params;
  const { appointment: appointmentParam } = await searchParams;
  if (!(await doctorCanSeePatient(me.doctorId, id))) notFound();

  const patient = await db.patient.findUnique({
    where: { id },
    include: {
      user: { select: { name: true, email: true, phone: true } },
      appointments: { where: { doctorId: me.doctorId }, orderBy: { startsAt: "desc" } },
      prescriptions: {
        orderBy: { startDate: "desc" },
        include: {
          items: { orderBy: { position: "asc" } },
          doctor: { select: { specialization: true, user: { select: { name: true } } } },
        },
      },
      records: {
        orderBy: [{ recordDate: "desc" }, { createdAt: "desc" }],
        include: { uploadedBy: { select: { name: true, role: true } } },
      },
    },
  });
  if (!patient) notFound();
  // After the response, so logging never slows the chart down.
  after(() => logAccess({ patientId: id, actorId: me.id, actorName: `Dr. ${me.name}`, action: "VIEW_CHART" }));

  const now = new Date();
  // The visit in focus: the one linked from the schedule, else today's or the most recent started one.
  const visit =
    patient.appointments.find((a) => a.id === appointmentParam) ??
    patient.appointments.find((a) => a.status !== "CANCELLED" && a.startsAt <= now);
  const prescribable = patient.appointments
    .filter((a) => a.status !== "CANCELLED")
    .slice(0, 10)
    .map((a) => ({ id: a.id, label: `${fmt.day(a.startsAt)}, ${fmt.time(a.startsAt)}` }));
  const today = dateOnly(todayISO());

  return (
    <>
      <header className="mb-8 border-b border-line pb-6">
        <h1 className="text-3xl font-semibold sm:text-[2.1rem]">{patient.user.name}</h1>
        <p className="mt-1 text-ink-soft">
          {ageFrom(patient.dateOfBirth)} years, {patient.gender.toLowerCase()}
          {patient.bloodGroup ? `, blood group ${patient.bloodGroup}` : ""}. Born {fmt.calendar(patient.dateOfBirth)}.
        </p>
        <p className="mt-1 text-ink-soft">
          {patient.user.phone}, {patient.user.email}
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <p
            className={`flex items-start gap-2 rounded-[var(--radius-control)] px-3.5 py-2 text-ui ${
              patient.allergies ? "bg-alert-wash text-alert" : "bg-line-soft text-ink-soft"
            }`}
          >
            {patient.allergies ? <Alert size={18} className="mt-0.5 shrink-0" /> : null}
            <span>
              <strong>Allergies:</strong> {patient.allergies ?? "none recorded"}
            </span>
          </p>
          <p className="rounded-[var(--radius-control)] bg-line-soft px-3.5 py-2 text-ui text-ink-soft">
            <strong className="text-ink">Conditions:</strong> {patient.conditions ?? "none recorded"}
          </p>
        </div>
      </header>

      <div className="grid gap-10 xl:grid-cols-[1.4fr_1fr]">
        <div className="space-y-10">
          {visit ? (
            <section className="panel p-5 sm:p-6">
              <div className="mb-4 flex flex-wrap items-center gap-3">
                <h2 className="text-xl font-semibold">
                  Visit on {fmt.day(visit.startsAt)}, {fmt.time(visit.startsAt)}
                </h2>
                <StatusPill status={visit.status} startsAt={visit.startsAt} />
              </div>
              {visit.reason ? (
                <p className="mb-4">
                  <span className="font-medium">Reason given: </span>
                  {visit.reason}
                </p>
              ) : null}
              <VisitNotes key={visit.id} appointmentId={visit.id} initial={visit.doctorNotes ?? ""} />
            </section>
          ) : null}

          <section>
            <SectionHeading>Write a prescription</SectionHeading>
            <div className="panel p-5 sm:p-6">
              <PrescriptionForm patientId={patient.id} appointments={prescribable} defaultAppointmentId={visit?.id} />
            </div>
          </section>

          <section>
            <SectionHeading>Prescriptions</SectionHeading>
            {patient.prescriptions.length ? (
              <div className="space-y-5">
                {patient.prescriptions.map((p) => (
                  <PrescriptionCard
                    key={p.id}
                    p={{ ...p, heading: `Dr. ${p.doctor.user.name}, ${p.doctor.specialization}` }}
                    active={p.endDate >= today}
                  />
                ))}
              </div>
            ) : (
              <div className="panel">
                <EmptyState title="No prescriptions yet" />
              </div>
            )}
          </section>
        </div>

        <div className="space-y-10">
          <section>
            <SectionHeading>Visits with you</SectionHeading>
            <ul className="panel rows">
              {patient.appointments.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-3 px-5 py-3">
                  <span className="tnum">
                    {fmt.date(a.startsAt)}, {fmt.time(a.startsAt)}
                  </span>
                  <StatusPill status={a.status} startsAt={a.startsAt} />
                </li>
              ))}
            </ul>
          </section>

          <section>
            <SectionHeading>Records</SectionHeading>
            {patient.records.length ? (
              <RecordList records={patient.records} />
            ) : (
              <div className="panel">
                <EmptyState title="No records yet" />
              </div>
            )}
          </section>

          <section>
            <SectionHeading>Add a record</SectionHeading>
            <div className="panel p-5">
              <RecordUpload action={uploadRecordForPatient} today={todayISO()} patientId={patient.id} />
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
