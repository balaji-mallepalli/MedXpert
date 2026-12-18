import type { Metadata } from "next";
import { Suspense } from "react";
import { EmptyState, PageHeader, SectionHeading, Skeleton } from "@/components/medical";
import { PrescriptionCard } from "@/components/prescription-card";
import { requirePatient } from "@/lib/auth";
import { db } from "@/lib/db";
import { dateOnly, todayISO } from "@/lib/time";

export const metadata: Metadata = { title: "Prescriptions" };

export default function PrescriptionsPage() {
  return (
    <>
      <PageHeader
        title="Prescriptions"
        description="Each medicine shows how many doses to take in the morning, afternoon and at night."
      />
      <Suspense fallback={<Skeleton className="h-80" />}>
        <Prescriptions />
      </Suspense>
    </>
  );
}

async function Prescriptions() {
  const me = await requirePatient();
  const all = await db.prescription.findMany({
    where: { patientId: me.patientId },
    orderBy: { startDate: "desc" },
    include: {
      items: { orderBy: { position: "asc" } },
      doctor: { select: { specialization: true, user: { select: { name: true } } } },
    },
  });
  if (!all.length)
    return (
      <div className="panel">
        <EmptyState title="No prescriptions yet">
          When a doctor prescribes something after your visit, it appears here.
        </EmptyState>
      </div>
    );

  const today = dateOnly(todayISO());
  const view = (p: (typeof all)[number]) => ({
    ...p,
    heading: `Dr. ${p.doctor.user.name}, ${p.doctor.specialization}`,
  });
  const active = all.filter((p) => p.endDate >= today).map(view);
  const past = all.filter((p) => p.endDate < today).map(view);

  return (
    <div className="space-y-10">
      <section>
        <SectionHeading>Current</SectionHeading>
        {active.length ? (
          <div className="space-y-5">
            {active.map((p) => (
              <PrescriptionCard key={p.id} p={p} active />
            ))}
          </div>
        ) : (
          <div className="panel">
            <EmptyState title="Nothing current">You&apos;ve finished all your prescribed courses.</EmptyState>
          </div>
        )}
      </section>
      {past.length ? (
        <section>
          <SectionHeading>Finished</SectionHeading>
          <div className="space-y-5">
            {past.map((p) => (
              <PrescriptionCard key={p.id} p={p} active={false} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
