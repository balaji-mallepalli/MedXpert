import Link from "next/link";
import { requireDoctor } from "@/lib/auth";
import { db } from "@/lib/db";

/** Shown on every doctor page until an admin has approved the doctor's registration. */
export async function VerificationNotice() {
  const me = await requireDoctor();
  if (me.verification === "APPROVED") return null;

  if (me.verification === "REJECTED") {
    const d = await db.doctor.findUniqueOrThrow({ where: { id: me.doctorId }, select: { verificationNote: true } });
    return (
      <div role="alert" className="mb-8 rounded-[var(--radius-panel)] border border-alert/30 bg-alert-wash px-5 py-4 text-alert">
        <p className="font-medium">We couldn&apos;t verify your registration</p>
        {d.verificationNote ? <p className="mt-1 text-ink">{d.verificationNote}</p> : null}
        <p className="mt-2 text-ui text-ink-soft">
          Patients can&apos;t find or book you yet.{" "}
          <Link href="/doctor/profile#registration" className="link">
            Correct your registration details
          </Link>{" "}
          and we&apos;ll check again.
        </p>
      </div>
    );
  }

  return (
    <div role="status" className="mb-8 rounded-[var(--radius-panel)] bg-amber-wash px-5 py-4">
      <p className="font-medium text-amber">We&apos;re checking your registration</p>
      <p className="mt-1 text-ui text-ink-soft">
        Patients can find and book you once it&apos;s approved. Meanwhile, set your working hours and profile so you&apos;re
        ready.
      </p>
    </div>
  );
}
