import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { approveDoctor } from "@/app/actions/admin";
import { SubmitButton } from "@/components/form";
import { PageHeader, Skeleton, VerificationPill } from "@/components/medical";
import { requireAdmin } from "@/lib/auth";
import { MEDICAL_REGISTER_URL } from "@/lib/constants";
import { db } from "@/lib/db";
import { clinicLine } from "@/lib/doctor-search";
import { fmt } from "@/lib/time";
import { RejectForm } from "./reject-form";

export const metadata: Metadata = { title: "Review doctor" };

export default function ReviewDoctorPage({ params }: PageProps<"/admin/doctors/[id]">) {
  return (
    <>
      <Link href="/admin" className="link mb-4 inline-block text-ui">
        All doctor reviews
      </Link>
      <Suspense fallback={<Skeleton className="h-96 max-w-3xl" />}>
        <Review params={params} />
      </Suspense>
    </>
  );
}

async function Review({ params }: { params: PageProps<"/admin/doctors/[id]">["params"] }) {
  await requireAdmin();
  const { id } = await params;
  const d = await db.doctor.findUnique({
    where: { id, closedAt: null },
    include: {
      user: { select: { name: true, email: true, emailVerifiedAt: true, phone: true, createdAt: true } },
      reviewedBy: { select: { name: true } },
    },
  });
  if (!d) notFound();
  // Someone who was suspended could delete their account and sign up again.
  const earlier = await db.doctor.findFirst({
    where: { licenseNumber: d.licenseNumber, closedAt: { not: null } },
    orderBy: { closedAt: "desc" },
    select: { closedAt: true, verification: true, verificationNote: true },
  });

  const facts: [string, string][] = [
    ["Name on account", `Dr. ${d.user.name}`],
    ["Medical council", d.registrationCouncil ?? "Not given"],
    ["Registration number", d.licenseNumber],
    ["Year of registration", d.registrationYear == null ? "Not given" : String(d.registrationYear)],
    ["Specialization", d.specialization],
    ["Years of experience", String(d.experienceYears)],
    ["Clinic", clinicLine(d) || "Not given"],
    ["Email", `${d.user.email} (${d.user.emailVerifiedAt ? "confirmed" : "not confirmed yet"})`],
    ["Phone", d.user.phone],
    ["Signed up", fmt.date(d.user.createdAt)],
    ["Sent for review", fmt.date(d.submittedAt)],
    ...(earlier?.closedAt
      ? [
          [
            "Earlier account",
            `Deleted ${fmt.date(earlier.closedAt)}, ${earlier.verification === "APPROVED" ? "was verified" : "was not verified"}${earlier.verificationNote ? `: ${earlier.verificationNote}` : ""}`,
          ] as [string, string],
        ]
      : []),
  ];

  return (
    <div className="max-w-3xl">
      <PageHeader title={`Dr. ${d.user.name}`} description={d.specialization} action={<VerificationPill status={d.verification} />} />

      {d.verification !== "PENDING" && d.reviewedAt ? (
        <p className="mb-6 text-ui text-ink-soft">
          {d.verification === "APPROVED" ? "Approved" : "Marked not verified"} by {d.reviewedBy?.name ?? "a removed admin"} on{" "}
          {fmt.date(d.reviewedAt)}
          {d.verificationNote ? `. Reason given: ${d.verificationNote}` : ""}
        </p>
      ) : null}

      <section className="panel p-6">
        <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
          {facts.map(([k, v]) => (
            <div key={k}>
              <dt className="text-meta text-ink-soft">{k}</dt>
              <dd className="tnum">{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="panel mt-6 p-6">
        <h2 className="text-xl font-semibold">How to check</h2>
        <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-ink-soft">
          <li>
            Open the{" "}
            <a href={MEDICAL_REGISTER_URL} target="_blank" rel="noreferrer" className="link">
              Indian Medical Register
            </a>{" "}
            and search by registration number and council.
          </li>
          <li>Check the name and year of registration match what&apos;s above.</li>
          <li>If anything doesn&apos;t match or the doctor isn&apos;t listed, mark them not verified and say what to fix.</li>
        </ol>
      </section>

      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        {d.verification !== "APPROVED" && !d.user.emailVerifiedAt ? (
          <div className="panel p-6">
            <h2 className="text-xl font-semibold">Approve</h2>
            <p className="mt-1 text-ui text-ink-soft">
              Waiting for the doctor to confirm their email. You can approve them once they open the link we sent.
            </p>
          </div>
        ) : d.verification !== "APPROVED" ? (
          <form action={approveDoctor} className="panel p-6">
            <input type="hidden" name="doctorId" value={d.id} />
            <h2 className="text-xl font-semibold">Approve</h2>
            <p className="mt-1 mb-4 text-ui text-ink-soft">The doctor appears in search and patients can book them.</p>
            <SubmitButton pending="Approving…">Approve doctor</SubmitButton>
          </form>
        ) : null}
        {d.verification !== "REJECTED" ? (
          <RejectForm doctorId={d.id} approved={d.verification === "APPROVED"} />
        ) : null}
      </div>
    </div>
  );
}
