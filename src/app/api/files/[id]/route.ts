import { after, NextResponse } from "next/server";
import { doctorCanSeePatient, getCurrentUser } from "@/lib/auth";
import { logAccess } from "@/lib/access-log";
import { db } from "@/lib/db";
import { readFileStream } from "@/lib/storage";

/** Streams a medical record file to its patient, or to a doctor the patient has booked. */
export async function GET(_: Request, ctx: RouteContext<"/api/files/[id]">) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in first" }, { status: 401 });

  const { id } = await ctx.params;
  const record = await db.medicalRecord.findUnique({
    where: { id },
    select: { patientId: true, title: true, storageKey: true, fileName: true, mimeType: true },
  });
  if (!record) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const allowed =
    (user.patient && user.patient.id === record.patientId) ||
    (user.doctor && (await doctorCanSeePatient(user.doctor.id, record.patientId)));
  // Same response as a missing file, so ids can't be probed.
  if (!allowed) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const stream = await readFileStream(record.storageKey);
  if (!stream) return NextResponse.json({ error: "File is missing from storage" }, { status: 404 });

  if (user.role === "DOCTOR") {
    after(() =>
      logAccess({
        patientId: record.patientId,
        actorId: user.id,
        actorName: `Dr. ${user.name}`,
        action: "OPEN_RECORD",
        recordTitle: record.title,
      }),
    );
  }

  return new Response(stream, {
    headers: {
      "Content-Type": record.mimeType,
      "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(record.fileName)}`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
