import "server-only";
import { db } from "./db";
import { clinicInstant, dateOnly, isDayOff, openSlots } from "./time";

/** Patients can only find and book doctors an admin has approved and who are taking bookings. */
export const BOOKABLE_DOCTOR = { acceptingNew: true, verification: "APPROVED", closedAt: null } as const;

export async function getOpenSlots(doctorId: string, dateISO: string) {
  const doctor = await db.doctor.findFirst({
    where: { id: doctorId, ...BOOKABLE_DOCTOR },
    select: {
      workDays: true,
      workStart: true,
      workEnd: true,
      slotMinutes: true,
      breakStart: true,
      breakEnd: true,
      timeOff: { where: { endDate: { gte: dateOnly(dateISO) } }, select: { startDate: true, endDate: true } },
    },
  });
  if (!doctor || isDayOff(dateISO, doctor.timeOff)) return { doctor, slots: [] as Date[] };

  const dayStart = clinicInstant(dateISO, "00:00");
  const dayEnd = new Date(dayStart.getTime() + 86_400_000);
  const taken = await db.appointment.findMany({
    where: { doctorId, status: "SCHEDULED", startsAt: { gte: dayStart, lt: dayEnd } },
    select: { startsAt: true, endsAt: true },
  });
  return { doctor, slots: openSlots(doctor, dateISO, taken) };
}
