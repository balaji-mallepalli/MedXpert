import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { cancelAppointment } from "@/app/actions/patient";
import { ConfirmButton } from "@/components/form";
import { Clipboard, Chat, FileIcon } from "@/components/icons";
import { AppointmentSlip, EmptyState, MedicineRow, SectionHeading, Skeleton } from "@/components/medical";
import { requirePatient } from "@/lib/auth";
import { RECORD_TYPES } from "@/lib/constants";
import { db } from "@/lib/db";
import { clinicLine } from "@/lib/doctor-search";
import { dateOnly, fmt, todayISO } from "@/lib/time";

export const metadata: Metadata = { title: "Overview" };

export default function PatientHome() {
  return (
    <>
      <Suspense fallback={<div className="mb-8 h-16" />}>
        <Greeting />
      </Suspense>
      {/*
        Mobile reads top to bottom: next visit, today's medicines, records, help.
        On wide screens it's two rows of two, with the medicines in the wider
        column so names and instructions fit on one or two lines.
      */}
      <div className="grid items-start gap-10 *:min-w-0 xl:grid-cols-[1fr_1.2fr]">
        <section className="xl:col-start-1 xl:row-start-1">
          <SectionHeading href="/patient/appointments" linkLabel="All appointments">
            Next appointment
          </SectionHeading>
          <Suspense fallback={<Skeleton className="h-52" />}>
            <NextAppointment />
          </Suspense>
        </section>

        <section className="xl:col-start-2 xl:row-start-1">
          <SectionHeading href="/patient/prescriptions" linkLabel="All prescriptions">
            Today&apos;s medicines
          </SectionHeading>
          <Suspense fallback={<Skeleton className="h-64" />}>
            <TodaysMedicines />
          </Suspense>
        </section>

        <section className="xl:col-start-1 xl:row-start-2">
          <SectionHeading href="/patient/records" linkLabel="All records">
            Recent records
          </SectionHeading>
          <Suspense fallback={<Skeleton className="h-40" />}>
            <RecentRecords />
          </Suspense>
        </section>

        <section className="xl:col-start-2 xl:row-start-2">
          <SectionHeading>Get help</SectionHeading>
          <div className="grid gap-3 sm:grid-cols-2">
            <Link href="/patient/symptoms" className="panel flex items-center gap-4 p-4 transition-colors hover:border-teal/50">
              <Clipboard className="shrink-0 text-ink-soft" />
              <span>
                <span className="block font-medium">Not feeling well?</span>
                <span className="text-ui text-ink-soft">Check your symptoms and see what to do next</span>
              </span>
            </Link>
            <Link href="/patient/assistant" className="panel flex items-center gap-4 p-4 transition-colors hover:border-teal/50">
              <Chat className="shrink-0 text-ink-soft" />
              <span>
                <span className="block font-medium">Have a health question?</span>
                <span className="text-ui text-ink-soft">Ask the health assistant, any time</span>
              </span>
            </Link>
          </div>
        </section>
      </div>
    </>
  );
}

async function Greeting() {
  // Reading the session makes this render per request, so "today" is the real today.
  await requirePatient();
  return (
    <header className="mb-8">
      <h1 className="text-3xl font-semibold sm:text-[2.1rem]">{fmt.long(new Date())}</h1>
    </header>
  );
}

async function NextAppointment() {
  const me = await requirePatient();
  const next = await db.appointment.findFirst({
    where: { patientId: me.patientId, status: "SCHEDULED", startsAt: { gt: new Date() } },
    orderBy: { startsAt: "asc" },
    include: { doctor: { include: { user: { select: { name: true } } } } },
  });
  if (!next)
    return (
      <div className="panel">
        <EmptyState
          title="No upcoming appointments"
          action={
            <Link href="/patient/appointments/book" className="btn btn-primary">
              Book a doctor
            </Link>
          }
        >
          Pick a doctor and a time that suits you.
        </EmptyState>
      </div>
    );

  return (
    <AppointmentSlip
      startsAt={next.startsAt}
      endsAt={next.endsAt}
      title={`Dr. ${next.doctor.user.name}`}
      subtitle={next.doctor.specialization}
      place={clinicLine(next.doctor)}
      reason={next.reason}
      actions={
        <form action={cancelAppointment}>
          <input type="hidden" name="appointmentId" value={next.id} />
          <ConfirmButton message="Cancel this appointment? The time will be released to other patients.">Cancel appointment</ConfirmButton>
        </form>
      }
    />
  );
}

async function TodaysMedicines() {
  const me = await requirePatient();
  const today = dateOnly(todayISO());
  const prescriptions = await db.prescription.findMany({
    where: { patientId: me.patientId, startDate: { lte: today }, endDate: { gte: today } },
    orderBy: { startDate: "desc" },
    include: { items: { orderBy: { position: "asc" } }, doctor: { include: { user: { select: { name: true } } } } },
  });
  // An item is still running if startDate + its own duration hasn't passed.
  const items = prescriptions.flatMap((p) =>
    p.items
      .filter((i) => p.startDate.getTime() + i.durationDays * 86_400_000 > today.getTime())
      .map((i) => ({ ...i, doctor: p.doctor.user.name })),
  );

  if (!items.length)
    return (
      <div className="panel">
        <EmptyState title="Nothing to take today">Medicines from your prescriptions show up here while you&apos;re taking them.</EmptyState>
      </div>
    );

  return (
    <div className="panel rows px-5">
      {items.map((item) => (
        <MedicineRow key={item.id} item={item} />
      ))}
    </div>
  );
}

async function RecentRecords() {
  const me = await requirePatient();
  const records = await db.medicalRecord.findMany({
    where: { patientId: me.patientId },
    orderBy: [{ recordDate: "desc" }, { createdAt: "desc" }],
    take: 3,
  });
  if (!records.length)
    return (
      <div className="panel">
        <EmptyState
          title="No records yet"
          action={
            <Link href="/patient/records" className="btn btn-outline btn-sm">
              Upload a report
            </Link>
          }
        >
          Add lab results, scans and discharge summaries so your doctors can see them.
        </EmptyState>
      </div>
    );
  return (
    <ul className="panel rows">
      {records.map((r) => (
        <li key={r.id}>
          <a href={`/api/files/${r.id}`} target="_blank" className="flex items-center gap-3 px-5 py-3.5 hover:bg-paper">
            <FileIcon className="shrink-0 text-ink-faint" />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{r.title}</span>
              <span className="text-ui text-ink-soft">
                {RECORD_TYPES[r.type]}, {fmt.calendar(r.recordDate)}
              </span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
