import "server-only";
import { db } from "./db";

const REPEAT_WINDOW_MS = 10 * 60_000;

/**
 * Records that someone other than the patient opened their chart or a file.
 * Repeat views by the same person within 10 minutes (page refreshes, saving
 * notes) count once, so the patient's list stays readable.
 */
export async function logAccess(entry: {
  patientId: string;
  actorId: string;
  actorName: string;
  action: "VIEW_CHART" | "OPEN_RECORD";
  recordTitle?: string;
}) {
  const recent = await db.accessLog.findFirst({
    where: {
      patientId: entry.patientId,
      actorId: entry.actorId,
      action: entry.action,
      recordTitle: entry.recordTitle ?? null,
      createdAt: { gte: new Date(Date.now() - REPEAT_WINDOW_MS) },
    },
    select: { id: true },
  });
  if (!recent) await db.accessLog.create({ data: entry });
}
