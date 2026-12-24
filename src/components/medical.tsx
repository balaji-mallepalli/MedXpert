import Link from "next/link";
import type { ReactNode } from "react";
import { fmt } from "@/lib/time";
import { MEAL_TIMING } from "@/lib/constants";

type Status = "SCHEDULED" | "COMPLETED" | "CANCELLED" | "NO_SHOW";

const STATUS: Record<Status | "PAST", { label: string; className: string }> = {
  SCHEDULED: { label: "Booked", className: "bg-teal-wash text-teal-deep" },
  PAST: { label: "Awaiting update", className: "bg-amber-wash text-amber" },
  COMPLETED: { label: "Completed", className: "bg-line-soft text-ink-soft" },
  CANCELLED: { label: "Cancelled", className: "bg-line-soft text-ink-faint line-through decoration-1" },
  NO_SHOW: { label: "Missed", className: "bg-amber-wash text-amber" },
};

const VERIFICATION = {
  PENDING: { label: "Being checked", className: "bg-amber-wash text-amber" },
  APPROVED: { label: "Verified", className: "bg-teal-wash text-teal-deep" },
  REJECTED: { label: "Not verified", className: "bg-alert-wash text-alert" },
} as const;

export function VerificationPill({ status }: { status: keyof typeof VERIFICATION }) {
  const v = VERIFICATION[status];
  return <span className={`inline-block rounded-full px-2.5 py-0.5 text-meta font-medium ${v.className}`}>{v.label}</span>;
}

export function StatusPill({ status, startsAt }: { status: Status; startsAt: Date }) {
  const key = status === "SCHEDULED" && startsAt < new Date() ? "PAST" : status;
  const s = STATUS[key];
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-meta font-medium ${s.className}`}>{s.label}</span>
  );
}

/**
 * The next appointment, set like a clinic appointment slip: the date block
 * on the left, the time large, then who and why.
 */
export function AppointmentSlip({
  startsAt,
  endsAt,
  title,
  subtitle,
  place,
  reason,
  actions,
}: {
  startsAt: Date;
  endsAt: Date;
  title: string;
  subtitle: string;
  place?: string;
  reason?: string | null;
  actions?: ReactNode;
}) {
  return (
    <article className="relative overflow-hidden rounded-[var(--radius-slip)] border border-teal/30 bg-surface">
      <div className="flex flex-col sm:flex-row">
        <div className="flex shrink-0 items-center gap-3 bg-teal px-5 py-4 text-white sm:w-36 sm:flex-col sm:items-start sm:justify-center sm:gap-0 sm:py-6">
          <span className="text-ui font-medium opacity-90">{fmt.weekday(startsAt)}</span>
          <span className="font-display text-5xl leading-none font-semibold tnum sm:mt-1">{fmt.dayNum(startsAt)}</span>
          <span className="text-ui font-medium opacity-90">{fmt.month(startsAt)}</span>
        </div>
        {/* perforation between the stub and the body */}
        <div aria-hidden className="hidden w-0 border-l-2 border-dashed border-teal/25 sm:block" />
        <div className="flex flex-1 flex-col gap-3 p-5 sm:p-6">
          <p className="font-display text-[2.4rem] leading-none font-semibold tnum text-ink">
            <span className="whitespace-nowrap">{fmt.time(startsAt)}</span>{" "}
            <span className="align-middle text-base font-normal whitespace-nowrap text-ink-faint">to {fmt.time(endsAt)}</span>
          </p>
          <div>
            <p className="text-lg font-semibold">{title}</p>
            <p className="text-ink-soft">{subtitle}</p>
            {place ? <p className="text-ui text-ink-soft">{place}</p> : null}
          </div>
          {reason ? <p className="border-l-2 border-line pl-3 text-ui text-ink-soft">{reason}</p> : null}
          {actions ? <div className="mt-1 flex flex-wrap gap-2">{actions}</div> : null}
        </div>
      </div>
    </article>
  );
}

type Dose = { morning: number; afternoon: number; night: number };

/** "1-0-1" style label, as written on pharmacy labels. */
export function doseCode(d: Dose) {
  return `${d.morning}-${d.afternoon}-${d.night}`;
}

/** Morning / afternoon / night dose grid for one medicine. */
export function DoseStrip({ dose, compact = false }: { dose: Dose; compact?: boolean }) {
  const slots: [string, number][] = [
    ["Morning", dose.morning],
    ["Afternoon", dose.afternoon],
    ["Night", dose.night],
  ];
  return (
    <div
      className="inline-grid grid-cols-3 overflow-hidden rounded-[var(--radius-control)] border border-line"
      role="img"
      aria-label={slots.map(([label, n]) => `${label}: ${n || "none"}`).join(", ")}
    >
      {slots.map(([label, n], i) => (
        <div
          key={label}
          className={`flex flex-col items-center ${compact ? "px-2.5 py-1" : "px-3.5 py-2"} ${i ? "border-l border-line" : ""} ${n ? "bg-teal-wash" : "bg-surface"}`}
        >
          <span className={`font-display font-semibold tnum ${compact ? "text-lg" : "text-2xl"} leading-none ${n ? "text-teal-deep" : "text-ink-faint/50"}`}>
            {n}
          </span>
          {!compact && <span className="mt-1 text-caption text-ink-soft">{label}</span>}
        </div>
      ))}
    </div>
  );
}

export function MedicineRow({
  item,
}: {
  item: Dose & {
    medication: string;
    strength: string | null;
    timing: keyof typeof MEAL_TIMING;
    durationDays: number;
    instructions: string | null;
  };
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-3 py-3.5">
      <DoseStrip dose={item} />
      <div className="min-w-32 flex-1">
        <p className="font-medium">
          {item.medication}
          {item.strength ? <span className="font-normal text-ink-soft"> {item.strength}</span> : null}
        </p>
        <p className="text-ui text-ink-soft">
          {MEAL_TIMING[item.timing]}, for {item.durationDays} {item.durationDays === 1 ? "day" : "days"}
          {item.instructions ? `. ${item.instructions}` : ""}
        </p>
      </div>
    </div>
  );
}

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="px-6 py-10 text-center">
      <p className="font-display text-lg font-semibold">{title}</p>
      {children ? <p className="mx-auto mt-1 max-w-md text-ink-soft">{children}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function PageHeader({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-3xl font-semibold sm:text-[2.1rem]">{title}</h1>
        {description ? <p className="mt-1 max-w-2xl text-ink-soft">{description}</p> : null}
      </div>
      {action}
    </header>
  );
}

export function SectionHeading({ children, href, linkLabel }: { children: ReactNode; href?: string; linkLabel?: string }) {
  return (
    <div className="mb-3 flex items-baseline justify-between gap-4">
      <h2 className="text-xl font-semibold">{children}</h2>
      {href ? (
        <Link href={href} className="link text-ui">
          {linkLabel}
        </Link>
      ) : null}
    </div>
  );
}

export function Skeleton({ className = "h-24" }: { className?: string }) {
  return <div className={`animate-pulse rounded-[var(--radius-panel)] bg-line-soft ${className}`} />;
}
