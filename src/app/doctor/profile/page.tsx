import type { Metadata } from "next";
import { Suspense } from "react";
import { EmailSettings } from "@/components/email-settings";
import { PageHeader, Skeleton, VerificationPill } from "@/components/medical";
import { requireDoctor } from "@/lib/auth";
import { db } from "@/lib/db";
import { CLINIC_TZ } from "@/lib/time";
import { DeleteAccount } from "./delete-account";
import { DoctorProfileForm } from "./doctor-profile-form";
import { RegistrationForm } from "./registration-form";
import { TimeOff } from "./time-off";

export const metadata: Metadata = { title: "Hours and profile" };

export default function DoctorProfilePage({ searchParams }: PageProps<"/doctor/profile">) {
  return (
    <>
      <PageHeader title="Hours and profile" description="Patients see this when choosing a doctor, and can only book inside your hours" />
      <Suspense fallback={<Skeleton className="h-[36rem] max-w-3xl" />}>
        <Profile searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Profile({ searchParams }: { searchParams: PageProps<"/doctor/profile">["searchParams"] }) {
  const me = await requireDoctor();
  const { welcome } = await searchParams;
  const [d, upcoming] = await Promise.all([
    db.doctor.findUniqueOrThrow({ where: { id: me.doctorId } }),
    db.appointment.count({ where: { doctorId: me.doctorId, status: "SCHEDULED", startsAt: { gt: new Date() } } }),
  ]);
  return (
    <>
      {welcome ? (
        <p role="status" className="mb-6 max-w-3xl rounded-[var(--radius-control)] bg-teal-wash px-4 py-3 text-teal-deep">
          <strong>Welcome to MedXpert.</strong> Set your working hours below while we check your registration.
        </p>
      ) : null}
      <section id="registration" className="panel mb-8 max-w-3xl scroll-mt-8 p-6">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="text-xl font-semibold">Medical registration</h2>
          <VerificationPill status={d.verification} />
        </div>
        {d.verification === "APPROVED" ? (
          <dl className="grid gap-4 sm:grid-cols-3">
            <div>
              <dt className="text-meta text-ink-soft">Council</dt>
              <dd>{d.registrationCouncil ?? "Not given"}</dd>
            </div>
            <div>
              <dt className="text-meta text-ink-soft">Registration number</dt>
              <dd className="tnum">{d.licenseNumber}</dd>
            </div>
            <div>
              <dt className="text-meta text-ink-soft">Year</dt>
              <dd className="tnum">{d.registrationYear ?? "Not given"}</dd>
            </div>
          </dl>
        ) : (
          <RegistrationForm
            initial={{
              licenseNumber: d.licenseNumber,
              registrationCouncil: d.registrationCouncil ?? "",
              registrationYear: d.registrationYear == null ? "" : String(d.registrationYear),
            }}
          />
        )}
      </section>
      <TimeOff doctorId={me.doctorId} />
      <DoctorProfileForm
        timezone={CLINIC_TZ}
        initial={{
          name: me.name,
          phone: me.phone,
          specialization: d.specialization,
          experienceYears: String(d.experienceYears),
          consultationFee: d.consultationFee == null ? "" : String(d.consultationFee),
          bio: d.bio ?? "",
          clinicName: d.clinicName ?? "",
          clinicAddress: d.clinicAddress ?? "",
          city: d.city ?? "",
          workDays: d.workDays,
          workStart: d.workStart,
          workEnd: d.workEnd,
          breakStart: d.breakStart ?? "",
          breakEnd: d.breakEnd ?? "",
          slotMinutes: String(d.slotMinutes),
          acceptingNew: d.acceptingNew,
        }}
      />
      <EmailSettings email={me.email} confirmed={Boolean(me.emailVerifiedAt)} className="max-w-3xl" />
      <DeleteAccount upcoming={upcoming} />
    </>
  );
}
