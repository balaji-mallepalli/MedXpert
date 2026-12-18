import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState, SectionHeading, Skeleton } from "@/components/medical";
import { requireDoctor } from "@/lib/auth";
import { db } from "@/lib/db";
import { clinicInstant, fmt, todayISO } from "@/lib/time";
import { DoctorAppointmentRow, appointmentInclude } from "./appointment-row";

export const metadata: Metadata = { title: "Today" };

export default function DoctorHome() {
  return (
    <Suspense fallback={<Skeleton className="h-96" />}>
      <Today />
    </Suspense>
  );
}

async function Today() {
  const me = await requireDoctor();
  const dayStart = clinicInstant(todayISO(), "00:00");
  const dayEnd = new Date(dayStart.getTime() + 86_400_000);
  const weekEnd = new Date(dayStart.getTime() + 7 * 86_400_000);
  const now = new Date();

  const [today, weekCount, awaiting, patientCount, doctor] = await Promise.all([
    db.appointment.findMany({
      where: { doctorId: me.doctorId, startsAt: { gte: dayStart, lt: dayEnd }, status: { not: "CANCELLED" } },
      orderBy: { startsAt: "asc" },
      include: appointmentInclude,
    }),
    db.appointment.count({ where: { doctorId: me.doctorId, status: "SCHEDULED", startsAt: { gte: dayEnd, lt: weekEnd } } }),
    db.appointment.count({ where: { doctorId: me.doctorId, status: "SCHEDULED", startsAt: { lt: dayStart } } }),
    db.patient.count({ where: { appointments: { some: { doctorId: me.doctorId } } } }),
    db.doctor.findUniqueOrThrow({ where: { id: me.doctorId }, select: { acceptingNew: true } }),
  ]);
  const left = today.filter((a) => a.status === "SCHEDULED" && a.endsAt > now).length;

  return (
    <>
      <header className="mb-8">
        <h1 className="text-3xl font-bold sm:text-[2.1rem]">Good {greeting(now)}, Dr. {me.name.split(" ")[0]}</h1>
        <p className="mt-1 text-ink-soft">{fmt.long(now)}</p>
      </header>

      {!doctor.acceptingNew ? (
        <p className="mb-6 rounded-[var(--radius-control)] bg-amber-wash px-4 py-3 text-amber">
          You&apos;re not accepting bookings, so patients can&apos;t find you.{" "}
          <Link href="/doctor/profile" className="link">
            Change this
          </Link>
        </p>
      ) : null}

      <dl className="mb-10 grid grid-cols-2 gap-px overflow-hidden rounded-[var(--radius-panel)] border border-line bg-line md:grid-cols-4">
        {[
          ["Today", today.length, "appointments"],
          ["Still to see", left, "today"],
          ["Next 7 days", weekCount, "booked"],
          ["Your patients", patientCount, "in total"],
        ].map(([label, value, unit]) => (
          <div key={label} className="bg-surface px-5 py-4">
            <dt className="text-[0.9rem] text-ink-soft">{label}</dt>
            <dd className="mt-1">
              <span className="font-display text-3xl font-bold tnum">{value}</span>{" "}
              <span className="text-[0.9rem] text-ink-soft">{unit}</span>
            </dd>
          </div>
        ))}
      </dl>

      {awaiting > 0 ? (
        <p className="mb-6 rounded-[var(--radius-control)] bg-amber-wash px-4 py-3 text-amber">
          {awaiting} past {awaiting === 1 ? "appointment needs" : "appointments need"} marking as completed or missed.{" "}
          <Link href="/doctor/appointments" className="link">
            Review them
          </Link>
        </p>
      ) : null}

      <SectionHeading href="/doctor/appointments" linkLabel="All appointments">
        Today&apos;s schedule
      </SectionHeading>
      {today.length ? (
        <ul className="panel rows">
          {today.map((a) => (
            <DoctorAppointmentRow key={a.id} a={a} />
          ))}
        </ul>
      ) : (
        <div className="panel">
          <EmptyState title="No appointments today">New bookings appear here as patients make them.</EmptyState>
        </div>
      )}
    </>
  );
}

function greeting(d: Date) {
  const h = fmt.hour(d);
  return h < 12 ? "morning" : h < 17 ? "afternoon" : "evening";
}
