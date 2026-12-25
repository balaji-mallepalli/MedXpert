import type { Metadata } from "next";
import { Suspense } from "react";
import { EmailSettings } from "@/components/email-settings";
import { PageHeader, Skeleton } from "@/components/medical";
import { requirePatient } from "@/lib/auth";
import { db } from "@/lib/db";
import { ProfileForm } from "./profile-form";
import { YourData } from "./your-data";

export const metadata: Metadata = { title: "Profile" };

export default function ProfilePage() {
  return (
    <>
      <PageHeader
        title="Profile"
        description="Doctors you book can see these details. Allergies and conditions also help the health assistant give safer answers."
      />
      <Suspense fallback={<Skeleton className="h-[32rem] max-w-2xl" />}>
        <Profile />
      </Suspense>
      <YourData />
    </>
  );
}

async function Profile() {
  const me = await requirePatient();
  const patient = await db.patient.findUniqueOrThrow({ where: { id: me.patientId } });
  return (
    <>
      <ProfileForm
        initial={{
          name: me.name,
          phone: me.phone,
          dateOfBirth: patient.dateOfBirth.toISOString().slice(0, 10),
          gender: patient.gender,
          bloodGroup: patient.bloodGroup ?? "",
          allergies: patient.allergies ?? "",
          conditions: patient.conditions ?? "",
        }}
      />
      <EmailSettings email={me.email} confirmed={Boolean(me.emailVerifiedAt)} className="max-w-2xl" />
    </>
  );
}
