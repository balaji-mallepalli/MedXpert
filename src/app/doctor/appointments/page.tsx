import type { Metadata } from "next";
import { Suspense } from "react";
import { EmptyState, PageHeader, SectionHeading, Skeleton } from "@/components/medical";
import { requireDoctor } from "@/lib/auth";
import { db } from "@/lib/db";
import { fmt } from "@/lib/time";
import { DoctorAppointmentRow, appointmentInclude, type DoctorAppointment } from "../appointment-row";

export const metadata: Metadata = { title: "Appointments" };

export default function DoctorAppointmentsPage() {
  return (
    <>
      <PageHeader title="Appointments" />
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Lists />
      </Suspense>
    </>
  );
}

async function Lists() {
  const me = await requireDoctor();
  const now = new Date();
  const [upcoming, needsUpdate, history] = await Promise.all([
    db.appointment.findMany({
      where: { doctorId: me.doctorId, status: "SCHEDULED", endsAt: { gt: now } },
      orderBy: { startsAt: "asc" },
      include: appointmentInclude,
    }),
    db.appointment.findMany({
      where: { doctorId: me.doctorId, status: "SCHEDULED", endsAt: { lte: now } },
      orderBy: { startsAt: "desc" },
      include: appointmentInclude,
    }),
    db.appointment.findMany({
      where: { doctorId: me.doctorId, status: { not: "SCHEDULED" } },
      orderBy: { startsAt: "desc" },
      take: 50,
      include: appointmentInclude,
    }),
  ]);

  // Group upcoming appointments by day.
  const byDay = new Map<string, DoctorAppointment[]>();
  for (const a of upcoming) {
    const key = fmt.long(a.startsAt);
    byDay.set(key, [...(byDay.get(key) ?? []), a]);
  }

  return (
    <div className="space-y-10">
      {needsUpdate.length ? (
        <section>
          <SectionHeading>Needs an update</SectionHeading>
          <p className="-mt-1 mb-3 text-ink-soft">These visits are over. Mark each one completed or missed.</p>
          <ul className="panel rows">
            {needsUpdate.map((a) => (
              <DoctorAppointmentRow key={a.id} a={a} showDate />
            ))}
          </ul>
        </section>
      ) : null}

      <section>
        <SectionHeading>Upcoming</SectionHeading>
        {byDay.size ? (
          <div className="space-y-6">
            {[...byDay].map(([day, list]) => (
              <div key={day}>
                <h3 className="mb-2 font-semibold text-ink-soft">{day}</h3>
                <ul className="panel rows">
                  {list.map((a) => (
                    <DoctorAppointmentRow key={a.id} a={a} />
                  ))}
                </ul>
              </div>
            ))}
          </div>
        ) : (
          <div className="panel">
            <EmptyState title="Nothing booked yet">Patients book into the hours you set under Hours and profile.</EmptyState>
          </div>
        )}
      </section>

      {history.length ? (
        <section>
          <SectionHeading>History</SectionHeading>
          <ul className="panel rows">
            {history.map((a) => (
              <DoctorAppointmentRow key={a.id} a={a} showDate />
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
