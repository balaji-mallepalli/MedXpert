import "server-only";
import { db } from "./db";
import { clinicInstant, openSlots } from "./time";

export async function getOpenSlots(doctorId: string, dateISO: string) {
  const doctor = await db.doctor.findUnique({
    where: { id: doctorId },
    select: { workDays: true, workStart: true, workEnd: true, slotMinutes: true, acceptingNew: true },
  });
  if (!doctor || !doctor.acceptingNew) return { doctor, slots: [] as Date[] };

  const dayStart = clinicInstant(dateISO, "00:00");
  const dayEnd = new Date(dayStart.getTime() + 86_400_000);
  const taken = await db.appointment.findMany({
    where: { doctorId, status: "SCHEDULED", startsAt: { gte: dayStart, lt: dayEnd } },
    select: { startsAt: true },
  });
  return { doctor, slots: openSlots(doctor, dateISO, taken.map((a) => a.startsAt)) };
}
