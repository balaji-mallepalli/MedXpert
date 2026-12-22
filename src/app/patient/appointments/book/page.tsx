import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader, Skeleton } from "@/components/medical";
import { requirePatient } from "@/lib/auth";
import { db } from "@/lib/db";
import { BOOKABLE_DOCTOR } from "@/lib/slots";
import { DAY_NAMES, fmt, nextDays, weekdayOf } from "@/lib/time";
import { BookingForm } from "./booking-form";

export const metadata: Metadata = { title: "Book a doctor" };

export default function BookPage({ searchParams }: PageProps<"/patient/appointments/book">) {
  return (
    <>
      <PageHeader title="Book a doctor" description="Choose a doctor, then pick one of their open times" />
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Booking searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Booking({ searchParams }: { searchParams: PageProps<"/patient/appointments/book">["searchParams"] }) {
  const me = await requirePatient();
  if (!me.emailVerifiedAt)
    return (
      <div className="panel max-w-2xl p-6">
        <h2 className="text-xl font-semibold">Confirm your email to book</h2>
        <p className="mt-1 text-ink-soft">
          Doctors keep time aside for each booking, so we check every patient&apos;s email first. Open the link we sent to{" "}
          {me.email}, or use Resend email above.
        </p>
      </div>
    );
  const { specialization, doctor } = await searchParams;
  const doctors = await db.doctor.findMany({
    where: BOOKABLE_DOCTOR,
    orderBy: [{ specialization: "asc" }, { user: { name: "asc" } }],
    select: {
      id: true,
      specialization: true,
      experienceYears: true,
      consultationFee: true,
      bio: true,
      workDays: true,
      workStart: true,
      workEnd: true,
      user: { select: { name: true } },
    },
  });

  const days = nextDays(14).map((iso) => {
    const d = new Date(`${iso}T12:00:00Z`);
    return { iso, weekday: weekdayOf(iso), label: fmt.day(d) };
  });

  return (
    <BookingForm
      doctors={doctors.map((d) => ({
        id: d.id,
        name: d.user.name,
        specialization: d.specialization,
        experienceYears: d.experienceYears,
        consultationFee: d.consultationFee,
        bio: d.bio,
        workDays: d.workDays,
        hours: `${d.workDays.map((n) => DAY_NAMES[n].slice(0, 3)).join(", ")}, ${d.workStart} to ${d.workEnd}`,
      }))}
      days={days}
      initialSpecialization={typeof specialization === "string" ? specialization : ""}
      initialDoctor={typeof doctor === "string" ? doctor : ""}
    />
  );
}
