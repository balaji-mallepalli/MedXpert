import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader, Skeleton } from "@/components/medical";
import { requirePatient } from "@/lib/auth";
import { db } from "@/lib/db";
import { clinicLine, doctorSearchWhere, parseDoctorSearch } from "@/lib/doctor-search";
import { BOOKABLE_DOCTOR } from "@/lib/slots";
import { DAY_NAMES, dateOnly, fmt, isDayOff, nextDays, todayISO, weekdayOf } from "@/lib/time";
import { BookingForm } from "./booking-form";
import { DoctorSearchForm, NoDoctors } from "./search-form";

export const metadata: Metadata = { title: "Book a doctor" };

/** Enough to compare. Beyond this, narrowing the search beats scrolling. */
const MAX_RESULTS = 30;

export default function BookPage({ searchParams }: PageProps<"/patient/appointments/book">) {
  return (
    <>
      <PageHeader title="Book a doctor" description="Find a doctor near you, then pick one of their open times" />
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
  const params = await searchParams;
  const search = parseDoctorSearch(params);
  const doctorId = typeof params.doctor === "string" ? params.doctor : "";
  // A link to one doctor shows just that doctor, unless they've stopped taking bookings.
  const where = { ...BOOKABLE_DOCTOR, ...doctorSearchWhere(search) };
  const direct = doctorId ? await db.doctor.count({ where: { ...BOOKABLE_DOCTOR, id: doctorId } }) : 0;

  const [doctors, total, cities] = await Promise.all([
    db.doctor.findMany({
      where: direct ? { ...BOOKABLE_DOCTOR, id: doctorId } : where,
      orderBy: [{ user: { name: "asc" } }, { id: "asc" }],
      take: MAX_RESULTS,
      select: {
        id: true,
        specialization: true,
        experienceYears: true,
        consultationFee: true,
        bio: true,
        clinicName: true,
        clinicAddress: true,
        city: true,
        workDays: true,
        workStart: true,
        workEnd: true,
        timeOff: { where: { endDate: { gte: dateOnly(todayISO()) } }, select: { startDate: true, endDate: true } },
        user: { select: { name: true } },
      },
    }),
    direct ? 1 : db.doctor.count({ where }),
    db.doctor.findMany({
      where: { ...BOOKABLE_DOCTOR, city: { not: null } },
      distinct: ["city"],
      orderBy: { city: "asc" },
      select: { city: true },
    }),
  ]);

  const days = nextDays(14).map((iso) => {
    const d = new Date(`${iso}T12:00:00Z`);
    return { iso, weekday: weekdayOf(iso), label: fmt.day(d) };
  });

  const searching = Boolean(search.q || search.city || search.specialization);
  return (
    <div className="space-y-8">
      <DoctorSearchForm search={search} cities={cities.flatMap((c) => c.city ?? [])} />
      {doctors.length ? (
        <BookingForm
          // A new search starts the choice over, so a doctor who's no longer listed can't stay picked.
          key={JSON.stringify([search, doctorId])}
          heading={
            total > doctors.length
              ? `First ${doctors.length} of ${total} doctors. Search to narrow them down.`
              : `${total} ${total === 1 ? "doctor" : "doctors"}`
          }
          doctors={doctors.map((d) => ({
            id: d.id,
            name: d.user.name,
            specialization: d.specialization,
            experienceYears: d.experienceYears,
            consultationFee: d.consultationFee,
            bio: d.bio,
            clinic: clinicLine(d),
            openDays: days.filter((day) => d.workDays.includes(day.weekday) && !isDayOff(day.iso, d.timeOff)).map((day) => day.iso),
            hours: `${d.workDays.map((n) => DAY_NAMES[n].slice(0, 3)).join(", ")}, ${d.workStart} to ${d.workEnd}`,
          }))}
          days={days.map(({ iso, label }) => ({ iso, label }))}
          initialDoctor={direct ? doctorId : ""}
        />
      ) : searching ? (
        <NoDoctors search={search} />
      ) : (
        <div className="panel p-8 text-center">
          <p className="font-display text-lg font-semibold">No doctors are taking bookings right now</p>
          <p className="mt-1 text-ink-soft">Check back soon</p>
        </div>
      )}
    </div>
  );
}
