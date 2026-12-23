import { TZDate } from "@date-fns/tz";
import { addMinutes, differenceInYears } from "date-fns";

/** Appointments are scheduled in the clinic's local time, whatever the server's TZ. */
export const CLINIC_TZ = process.env.CLINIC_TIMEZONE || "Asia/Kolkata";

export const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function todayISO() {
  return fmt.iso(new Date());
}

export function isISODate(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));
}

/** The instant a clinic-local date and HH:mm time refer to. */
export function clinicInstant(dateISO: string, hhmm: string) {
  const [y, m, d] = dateISO.split("-").map(Number);
  const [h, min] = hhmm.split(":").map(Number);
  return new Date(new TZDate(y, m - 1, d, h, min, CLINIC_TZ).getTime());
}

export function weekdayOf(dateISO: string) {
  const [y, m, d] = dateISO.split("-").map(Number);
  return new TZDate(y, m - 1, d, 12, 0, CLINIC_TZ).getDay();
}

export function nextDays(count: number) {
  // Step from midday so a DST shift can't push a day over a date boundary.
  const noon = clinicInstant(todayISO(), "12:00").getTime();
  return Array.from({ length: count }, (_, i) => fmt.iso(new Date(noon + i * 86_400_000)));
}

export function addDays(dateISO: string, count: number) {
  return new Date(Date.parse(dateISO) + count * 86_400_000).toISOString().slice(0, 10);
}

/** Whether a date falls in any of a doctor's days off, which include both ends. */
export function isDayOff(dateISO: string, timeOff: { startDate: Date; endDate: Date }[]) {
  const day = dateOnly(dateISO).getTime();
  return timeOff.some((t) => t.startDate.getTime() <= day && day <= t.endDate.getTime());
}

type Break = { breakStart?: string | null; breakEnd?: string | null };
type Visit = { startsAt: Date; endsAt: Date };

/** Whether a visit overlaps the doctor's daily break. */
export function duringBreak({ breakStart, breakEnd }: Break, { startsAt, endsAt }: Visit) {
  if (!breakStart || !breakEnd) return false;
  const day = fmt.iso(startsAt);
  return startsAt < clinicInstant(day, breakEnd) && endsAt > clinicInstant(day, breakStart);
}

type Schedule = { workDays: number[]; workStart: string; workEnd: string; slotMinutes: number } & Break;

/** Open start times for one day, skipping the break, booked visits and anything less than 30 minutes away. */
export function openSlots(schedule: Schedule, dateISO: string, taken: Visit[]) {
  if (!schedule.workDays.includes(weekdayOf(dateISO))) return [];
  const earliest = Date.now() + 30 * 60_000;
  const end = clinicInstant(dateISO, schedule.workEnd).getTime();

  const slots: Date[] = [];
  let t = clinicInstant(dateISO, schedule.workStart);
  while (addMinutes(t, schedule.slotMinutes).getTime() <= end) {
    const slot = { startsAt: t, endsAt: addMinutes(t, schedule.slotMinutes) };
    if (duringBreak(schedule, slot)) {
      t = clinicInstant(dateISO, schedule.breakEnd!); // start again right after the break
      continue;
    }
    // Compare whole visits, not start times: ones booked under older hours may start between slots.
    const booked = taken.some((v) => v.startsAt < slot.endsAt && v.endsAt > slot.startsAt);
    if (t.getTime() >= earliest && !booked) slots.push(t);
    t = slot.endsAt;
  }
  return slots;
}

// Formatting uses Intl directly: TZDate calls `new Date()` internally, which
// Next.js rejects in statically prerendered pages.
function formatter(locale: string, options: Intl.DateTimeFormatOptions, timeZone = CLINIC_TZ) {
  const f = new Intl.DateTimeFormat(locale, { timeZone, ...options });
  return (d: Date) => f.format(d);
}

const hour24 = formatter("en-GB", { hour: "numeric", hourCycle: "h23" });

export const fmt = {
  time: formatter("en-US", { hour: "numeric", minute: "2-digit", hour12: true }),
  day: formatter("en-GB", { weekday: "short", day: "numeric", month: "short" }),
  date: formatter("en-GB", { day: "numeric", month: "short", year: "numeric" }),
  long: formatter("en-GB", { weekday: "long", day: "numeric", month: "long" }),
  weekday: formatter("en-GB", { weekday: "long" }),
  dayNum: formatter("en-GB", { day: "numeric" }),
  month: formatter("en-GB", { month: "short" }),
  iso: formatter("en-CA", { year: "numeric", month: "2-digit", day: "2-digit" }),
  hour: (d: Date) => Number(hour24(d)),
  /** @db.Date columns come back as UTC midnight; format them without shifting. */
  calendar: formatter("en-GB", { day: "numeric", month: "short", year: "numeric" }, "UTC"),
};

export function ageFrom(dob: Date) {
  return differenceInYears(new Date(), dob);
}

/** Midnight UTC for a yyyy-MM-dd string, matching how @db.Date is stored. */
export function dateOnly(dateISO: string) {
  return new Date(`${dateISO}T00:00:00.000Z`);
}
