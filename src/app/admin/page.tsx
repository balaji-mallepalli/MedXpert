import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState, PageHeader, Skeleton } from "@/components/medical";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { fmt } from "@/lib/time";

export const metadata: Metadata = { title: "Doctor reviews" };

const TABS = [
  { key: "PENDING", label: "Waiting for review" },
  { key: "APPROVED", label: "Verified" },
  { key: "REJECTED", label: "Not verified" },
] as const;
type Status = (typeof TABS)[number]["key"];

export default function AdminHome({ searchParams }: PageProps<"/admin">) {
  return (
    <>
      <PageHeader
        title="Doctor reviews"
        description="Check each doctor on the Indian Medical Register before approving. Patients can only find and book verified doctors."
      />
      <Suspense fallback={<Skeleton className="h-64" />}>
        <Reviews searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Reviews({ searchParams }: { searchParams: PageProps<"/admin">["searchParams"] }) {
  await requireAdmin();
  const { status: raw, done } = await searchParams;
  const status: Status = TABS.some((t) => t.key === raw) ? (raw as Status) : "PENDING";

  const [counts, doctors] = await Promise.all([
    db.doctor.groupBy({ by: ["verification"], where: { closedAt: null }, _count: true }),
    db.doctor.findMany({
      where: { verification: status, closedAt: null },
      // Oldest first while waiting, so no one gets stuck at the bottom
      orderBy: status === "PENDING" ? { submittedAt: "asc" } : { reviewedAt: "desc" },
      take: 200,
      select: {
        id: true,
        specialization: true,
        licenseNumber: true,
        registrationCouncil: true,
        submittedAt: true,
        reviewedAt: true,
        user: { select: { name: true, emailVerifiedAt: true } },
      },
    }),
  ]);
  const count = (s: Status) => counts.find((c) => c.verification === s)?._count ?? 0;

  return (
    <>
      {done === "approved" || done === "rejected" ? (
        <p role="status" className="mb-6 rounded-[var(--radius-control)] bg-teal-wash px-4 py-3 text-teal-deep">
          {done === "approved" ? "Doctor approved. Patients can now find and book them" : "Doctor marked as not verified"}
        </p>
      ) : null}

      <nav aria-label="Review status" className="mb-5 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={`/admin?status=${t.key}`}
            aria-current={t.key === status ? "page" : undefined}
            className={`rounded-[var(--radius-control)] border px-3 py-1.5 text-ui transition-colors ${
              t.key === status ? "border-ink bg-ink text-white" : "border-line bg-surface hover:border-ink-faint"
            }`}
          >
            {t.label} <span className="tnum opacity-70">{count(t.key)}</span>
          </Link>
        ))}
      </nav>

      {doctors.length === 0 ? (
        <div className="panel">
          <EmptyState title={status === "PENDING" ? "No one is waiting" : "Nobody here yet"}>
            {status === "PENDING" ? "New doctor sign-ups appear here." : null}
          </EmptyState>
        </div>
      ) : (
        <div className="panel overflow-x-auto">
          <table className="w-full text-left sm:min-w-[40rem]">
            <thead className="border-b border-line text-meta text-ink-soft">
              <tr className="max-sm:hidden">
                <th className="px-5 py-3 font-medium">Doctor</th>
                <th className="px-5 py-3 font-medium">Registration</th>
                <th className="px-5 py-3 font-medium">{status === "PENDING" ? "Signed up" : "Reviewed"}</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-line-soft">
              {doctors.map((d) => (
                <tr key={d.id}>
                  <td className="px-5 py-3">
                    <Link href={`/admin/doctors/${d.id}`} className="font-medium hover:underline">
                      Dr. {d.user.name}
                    </Link>
                    <p className="text-meta text-ink-soft">
                      {d.specialization}
                      {d.user.emailVerifiedAt ? "" : ", email not confirmed"}
                    </p>
                    {/* On a phone the registration columns move in here */}
                    <p className="mt-1 text-meta [overflow-wrap:anywhere] text-ink-soft tnum sm:hidden">
                      <span className="block">{d.licenseNumber}</span>
                      {d.registrationCouncil ?? "Council not given"}
                    </p>
                  </td>
                  <td className="px-5 py-3 max-sm:hidden">
                    <p className="tnum">{d.licenseNumber}</p>
                    <p className="text-meta text-ink-soft">{d.registrationCouncil ?? "Council not given"}</p>
                  </td>
                  <td className="px-5 py-3 text-ui text-ink-soft max-sm:hidden">
                    {fmt.date(status === "PENDING" ? d.submittedAt : (d.reviewedAt ?? d.submittedAt))}
                  </td>
                  <td className="px-5 py-3 text-right">
                    <Link href={`/admin/doctors/${d.id}`} className="btn btn-outline btn-sm">
                      Review
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
