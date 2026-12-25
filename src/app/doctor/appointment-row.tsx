import Link from "next/link";
import { updateAppointmentStatus } from "@/app/actions/doctor";
import { ConfirmButton } from "@/components/form";
import { StatusPill } from "@/components/medical";
import { ageFrom, fmt } from "@/lib/time";

export type DoctorAppointment = {
  id: string;
  startsAt: Date;
  endsAt: Date;
  status: "SCHEDULED" | "COMPLETED" | "CANCELLED" | "NO_SHOW";
  reason: string | null;
  patient: { id: string; dateOfBirth: Date; gender: string; allergies: string | null; user: { name: string; phone: string } };
};

function StatusButton({ id, status, children }: { id: string; status: string; children: React.ReactNode }) {
  return (
    <form action={updateAppointmentStatus}>
      <input type="hidden" name="appointmentId" value={id} />
      <input type="hidden" name="status" value={status} />
      <button className="btn btn-outline btn-sm">{children}</button>
    </form>
  );
}

export function DoctorAppointmentRow({ a, showDate = false }: { a: DoctorAppointment; showDate?: boolean }) {
  const now = new Date();
  const started = a.startsAt <= now;
  const inProgress = started && a.endsAt > now && a.status === "SCHEDULED";

  return (
    <li className={`flex flex-wrap items-center gap-x-5 gap-y-3 px-5 py-4 ${inProgress ? "bg-teal-wash/50" : ""}`}>
      <div className="w-24 shrink-0">
        <p className="font-display text-xl leading-tight font-semibold tnum">{fmt.time(a.startsAt)}</p>
        {showDate ? <p className="text-meta text-ink-soft">{fmt.day(a.startsAt)}</p> : null}
        {inProgress ? <p className="text-meta font-medium text-teal-deep">Now</p> : null}
      </div>
      <div className="min-w-40 flex-1">
        <Link href={`/doctor/patients/${a.patient.id}`} className="font-medium hover:text-teal-deep hover:underline">
          {a.patient.user.name}
        </Link>
        <span className="text-ink-soft">
          , {ageFrom(a.patient.dateOfBirth)}, {a.patient.gender.toLowerCase()}
        </span>
        {a.reason ? <p className="text-ui text-ink-soft">{a.reason}</p> : null}
        {a.patient.allergies ? <p className="text-meta font-medium text-alert">Allergies: {a.patient.allergies}</p> : null}
      </div>
      <StatusPill status={a.status} startsAt={a.startsAt} />
      <div className="flex flex-wrap gap-2">
        {a.status === "SCHEDULED" && started ? (
          <>
            <StatusButton id={a.id} status="COMPLETED">
              Mark completed
            </StatusButton>
            <StatusButton id={a.id} status="NO_SHOW">
              Didn&apos;t come
            </StatusButton>
          </>
        ) : null}
        {a.status === "SCHEDULED" && !started ? (
          <form action={updateAppointmentStatus}>
            <input type="hidden" name="appointmentId" value={a.id} />
            <input type="hidden" name="status" value="CANCELLED" />
            <ConfirmButton message={`Cancel ${a.patient.user.name}'s appointment? We'll email them. If it's soon, call them too: ${a.patient.user.phone}.`}>
              Cancel
            </ConfirmButton>
          </form>
        ) : null}
        <Link href={`/doctor/patients/${a.patient.id}?appointment=${a.id}`} className="btn btn-primary btn-sm">
          Open chart
        </Link>
      </div>
    </li>
  );
}

export const appointmentInclude = {
  patient: {
    select: {
      id: true,
      dateOfBirth: true,
      gender: true,
      allergies: true,
      user: { select: { name: true, phone: true } },
    },
  },
} as const;
