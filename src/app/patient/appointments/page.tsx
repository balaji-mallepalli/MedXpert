import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { cancelAppointment } from "@/app/actions/patient";
import { ConfirmButton } from "@/components/form";
import { Plus } from "@/components/icons";
import { EmptyState, PageHeader, SectionHeading, Skeleton, StatusPill } from "@/components/medical";
import { requirePatient } from "@/lib/auth";
import { db } from "@/lib/db";
import { clinicLine } from "@/lib/doctor-search";
import { fmt } from "@/lib/time";

export const metadata: Metadata = { title: "Appointments" };

export default function AppointmentsPage({ searchParams }: PageProps<"/patient/appointments">) {
  return (
    <>
      <PageHeader
        title="Appointments"
        action={
          <Link href="/patient/appointments/book" className="btn btn-primary">
            <Plus size={18} /> Book a doctor
          </Link>
        }
      />
      <Suspense fallback={null}>
        <BookedNotice searchParams={searchParams} />
      </Suspense>
      <Suspense fallback={<Skeleton className="h-72" />}>
        <AppointmentLists />
      </Suspense>
    </>
  );
}

async function BookedNotice({ searchParams }: { searchParams: PageProps<"/patient/appointments">["searchParams"] }) {
  const { booked } = await searchParams;
  if (!booked) return null;
  return (
    <p role="status" className="mb-6 rounded-[var(--radius-control)] bg-teal-wash px-4 py-3 font-medium text-teal-deep">
      Appointment booked. We&apos;ll email you the details.
    </p>
  );
}

async function AppointmentLists() {
  const me = await requirePatient();
  const all = await db.appointment.findMany({
    where: { patientId: me.patientId },
    orderBy: { startsAt: "desc" },
    include: { doctor: { include: { user: { select: { name: true, phone: true } } } } },
  });
  const now = new Date();
  const upcoming = all.filter((a) => a.status === "SCHEDULED" && a.startsAt > now).reverse();
  const past = all.filter((a) => !(a.status === "SCHEDULED" && a.startsAt > now));

  return (
    <div className="space-y-10">
      <section>
        <SectionHeading>Upcoming</SectionHeading>
        {upcoming.length ? (
          <ul className="panel rows">
            {upcoming.map((a) => (
              <AppointmentRow key={a.id} a={a}>
                <form action={cancelAppointment}>
                  <input type="hidden" name="appointmentId" value={a.id} />
                  <ConfirmButton message="Cancel this appointment? The time will be released to other patients.">Cancel</ConfirmButton>
                </form>
              </AppointmentRow>
            ))}
          </ul>
        ) : (
          <div className="panel">
            <EmptyState title="Nothing booked">When you book a doctor, the appointment shows up here.</EmptyState>
          </div>
        )}
      </section>

      {past.length ? (
        <section>
          <SectionHeading>Past and cancelled</SectionHeading>
          <ul className="panel rows">
            {past.map((a) => (
              <AppointmentRow key={a.id} a={a} />
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

type Row = {
  id: string;
  startsAt: Date;
  status: "SCHEDULED" | "COMPLETED" | "CANCELLED" | "NO_SHOW";
  reason: string | null;
  doctorNotes: string | null;
  doctor: {
    specialization: string;
    clinicName: string | null;
    clinicAddress: string | null;
    city: string | null;
    user: { name: string };
  };
};

function AppointmentRow({ a, children }: { a: Row; children?: React.ReactNode }) {
  return (
    <li className="flex flex-wrap items-center gap-x-5 gap-y-3 px-5 py-4">
      <div className="w-14 shrink-0 text-center">
        <p className="text-meta font-medium text-ink-soft">{fmt.month(a.startsAt)}</p>
        <p className="font-display text-3xl leading-none font-semibold tnum">{fmt.dayNum(a.startsAt)}</p>
      </div>
      {/* The minimum width sends the status and button to the next line on a phone, instead of squeezing the text. */}
      <div className="min-w-40 flex-1">
        <p className="font-medium">
          {fmt.time(a.startsAt)}, Dr. {a.doctor.user.name}
        </p>
        <p className="text-ui text-ink-soft">
          {a.doctor.specialization}
          {a.reason ? `. ${a.reason}` : ""}
        </p>
        {clinicLine(a.doctor) ? <p className="text-ui text-ink-soft">{clinicLine(a.doctor)}</p> : null}
        {a.doctorNotes && a.status === "COMPLETED" ? (
          <p className="mt-1 text-ui">Doctor&apos;s note: {a.doctorNotes}</p>
        ) : null}
      </div>
      <div className="flex items-center gap-3">
        <StatusPill status={a.status} startsAt={a.startsAt} />
        {children}
      </div>
    </li>
  );
}
