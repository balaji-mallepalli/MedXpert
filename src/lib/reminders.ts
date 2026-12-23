import "server-only";
import { reportProblem } from "./alerts";
import { VISIT_SELECT, reminderForPatient } from "./appointment-emails";
import { db } from "./db";
import { sendEmail } from "./email";
import { clinicInstant, nextDays } from "./time";

const AT_ONCE = 5; // Gmail refuses many connections at the same time
const HOUR = 3_600_000;

/**
 * Emails patients about visits between now and the end of tomorrow. Safe to run
 * twice: each visit is marked before its email goes out, so only one run gets it.
 */
export async function sendReminders() {
  const now = new Date();
  const dayAfterTomorrow = clinicInstant(nextDays(3)[2], "00:00");
  const due = await db.appointment.findMany({
    where: {
      status: "SCHEDULED",
      reminderSentAt: null,
      startsAt: { gt: now, lt: dayAfterTomorrow },
      // Someone who booked a few hours ago has just had the confirmation.
      createdAt: { lt: new Date(now.getTime() - 6 * HOUR) },
      // Don't send patients to a doctor an admin has suspended.
      doctor: { verification: "APPROVED" },
    },
    orderBy: { startsAt: "asc" },
    select: { id: true, ...VISIT_SELECT },
  });

  let sent = 0;
  let failed = 0;
  for (let i = 0; i < due.length; i += AT_ONCE) {
    await Promise.all(
      due.slice(i, i + AT_ONCE).map(async ({ id, ...visit }) => {
        // Checked again here: the visit may have been cancelled, or another run may have it.
        const { count } = await db.appointment.updateMany({
          where: { id, status: "SCHEDULED", reminderSentAt: null },
          data: { reminderSentAt: new Date() },
        });
        if (!count) return;
        try {
          await sendEmail(visit.patient.user.email, reminderForPatient(visit));
          sent++;
        } catch (err) {
          failed++;
          reportProblem("An appointment reminder failed", err);
          // Let a later run try again.
          await db.appointment.updateMany({ where: { id }, data: { reminderSentAt: null } });
        }
      }),
    );
  }
  console.info(`Reminders: ${sent} sent, ${failed} failed.`);
  return { sent, failed };
}
