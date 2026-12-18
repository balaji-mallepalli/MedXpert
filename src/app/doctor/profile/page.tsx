import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader, Skeleton } from "@/components/medical";
import { requireDoctor } from "@/lib/auth";
import { db } from "@/lib/db";
import { CLINIC_TZ } from "@/lib/time";
import { DoctorProfileForm } from "./doctor-profile-form";

export const metadata: Metadata = { title: "Hours and profile" };

export default function DoctorProfilePage({ searchParams }: PageProps<"/doctor/profile">) {
  return (
    <>
      <PageHeader title="Hours and profile" description="Patients see this when choosing a doctor, and can only book inside your hours." />
      <Suspense fallback={<Skeleton className="h-[36rem] max-w-3xl" />}>
        <Profile searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Profile({ searchParams }: { searchParams: PageProps<"/doctor/profile">["searchParams"] }) {
  const me = await requireDoctor();
  const { welcome } = await searchParams;
  const d = await db.doctor.findUniqueOrThrow({ where: { id: me.doctorId } });
  return (
    <>
      {welcome ? (
        <p role="status" className="mb-6 max-w-3xl rounded-[var(--radius-control)] bg-teal-wash px-4 py-3 text-teal-deep">
          <strong>Welcome to MedXpert.</strong> Check your working hours below. Patients can book you as soon as you save.
        </p>
      ) : null}
      <DoctorProfileForm
        email={me.email}
        timezone={CLINIC_TZ}
        initial={{
          name: me.name,
          phone: me.phone,
          specialization: d.specialization,
          experienceYears: String(d.experienceYears),
          consultationFee: d.consultationFee == null ? "" : String(d.consultationFee),
          bio: d.bio ?? "",
          workDays: d.workDays,
          workStart: d.workStart,
          workEnd: d.workEnd,
          slotMinutes: String(d.slotMinutes),
          acceptingNew: d.acceptingNew,
        }}
      />
    </>
  );
}
