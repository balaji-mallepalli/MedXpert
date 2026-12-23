import Link from "next/link";
import { removeTimeOff } from "@/app/actions/doctor";
import { ConfirmButton } from "@/components/form";
import { db } from "@/lib/db";
import { dateOnly, fmt, isDayOff, todayISO } from "@/lib/time";
import { TimeOffForm } from "./time-off-form";

/** Its own form, apart from the hours below, because it takes effect at once. */
export async function TimeOff({ doctorId }: { doctorId: string }) {
  const today = todayISO();
  const [timeOff, visits] = await Promise.all([
    db.timeOff.findMany({ where: { doctorId, endDate: { gte: dateOnly(today) } }, orderBy: { startDate: "asc" } }),
    db.appointment.findMany({
      where: { doctorId, status: "SCHEDULED", startsAt: { gt: new Date() } },
      select: { startsAt: true },
    }),
  ]);
  const rows = timeOff.map((t) => ({
    id: t.id,
    label:
      t.startDate.getTime() === t.endDate.getTime()
        ? fmt.calendar(t.startDate)
        : `${fmt.calendar(t.startDate)} to ${fmt.calendar(t.endDate)}`,
    booked: visits.filter((v) => isDayOff(fmt.iso(v.startsAt), [t])).length,
  }));

  return (
    <section id="time-off" className="panel mb-8 max-w-3xl scroll-mt-8 space-y-5 p-6 sm:p-7">
      <div>
        <h2 className="text-xl font-semibold">Days off</h2>
        <p className="mt-1 text-ui text-ink-soft">Holidays and leave. Patients can&apos;t book you on these dates.</p>
      </div>
      {rows.length ? (
        <ul className="rows border-y border-line">
          {rows.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <span>
                <span className="font-medium tnum">{r.label}</span>
                {r.booked ? (
                  <Link href="/doctor/appointments" className="link block text-ui">
                    {r.booked === 1 ? "1 visit still booked" : `${r.booked} visits still booked`}
                  </Link>
                ) : null}
              </span>
              <form action={removeTimeOff}>
                <input type="hidden" name="id" value={r.id} />
                <ConfirmButton
                  message={`Remove ${r.label} from your days off? Patients will be able to book you then.`}
                  className="btn btn-outline btn-sm"
                  aria-label={`Remove ${r.label}`}
                >
                  Remove
                </ConfirmButton>
              </form>
            </li>
          ))}
        </ul>
      ) : null}
      <TimeOffForm today={today} />
    </section>
  );
}
