import type { Metadata } from "next";
import { Suspense } from "react";
import { deleteRecord, uploadRecord } from "@/app/actions/patient";
import { ConfirmButton } from "@/components/form";
import { EmptyState, PageHeader, SectionHeading, Skeleton } from "@/components/medical";
import { RecordList } from "@/components/record-list";
import { RecordUpload } from "@/components/record-upload";
import { requirePatient } from "@/lib/auth";
import { db } from "@/lib/db";
import { todayISO } from "@/lib/time";

export const metadata: Metadata = { title: "Records" };

export default function RecordsPage() {
  return (
    <>
      <PageHeader
        title="Medical records"
        description="Lab results, scans and other reports. Doctors you've booked with can open them."
      />
      <div className="grid gap-10 xl:grid-cols-[1fr_22rem]">
        <section>
          <SectionHeading>Your records</SectionHeading>
          <Suspense fallback={<Skeleton className="h-72" />}>
            <Records />
          </Suspense>
        </section>
        <section>
          <SectionHeading>Add a record</SectionHeading>
          <div className="panel p-5">
            <Suspense fallback={<Skeleton className="h-96" />}>
              <Upload />
            </Suspense>
          </div>
        </section>
      </div>
    </>
  );
}

async function Upload() {
  await requirePatient();
  return <RecordUpload action={uploadRecord} today={todayISO()} />;
}

async function Records() {
  const me = await requirePatient();
  const records = await db.medicalRecord.findMany({
    where: { patientId: me.patientId },
    orderBy: [{ recordDate: "desc" }, { createdAt: "desc" }],
    include: { uploadedBy: { select: { name: true, role: true } } },
  });
  if (!records.length)
    return (
      <div className="panel">
        <EmptyState title="No records yet">Upload your first report using the form.</EmptyState>
      </div>
    );
  return (
    <RecordList
      records={records.map((r) => ({ ...r, canDelete: r.uploadedById === me.id }))}
      renderAction={(r) =>
        r.canDelete ? (
          <form action={deleteRecord}>
            <input type="hidden" name="recordId" value={r.id} />
            <ConfirmButton message={`Delete “${r.title}”? This can't be undone.`} aria-label={`Delete ${r.title}`}>
              Delete
            </ConfirmButton>
          </form>
        ) : null
      }
    />
  );
}
