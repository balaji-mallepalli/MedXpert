import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <>
      <h1 className="text-3xl font-semibold">Sign in</h1>
      <p className="mt-1 text-ink-soft">Patients and doctors sign in here</p>
      <Suspense fallback={null}>
        <LoginNotice searchParams={searchParams} />
      </Suspense>
      <div className="panel mt-7 p-6 sm:p-7">
        <Suspense fallback={<div className="h-64" />}>
          <LoginForm />
        </Suspense>
      </div>
      <p className="mt-6 text-ink-soft">
        New to MedXpert?{" "}
        <Link href="/register/patient" className="link">
          Create a patient account
        </Link>{" "}
        or{" "}
        <Link href="/register/doctor" className="link">
          join as a doctor
        </Link>
        .
      </p>
    </>
  );
}

const NOTICES: Record<string, string> = {
  deleted: "Your account and data have been deleted",
  closed: "Your account has been deleted. Your patients keep their past visits and prescriptions.",
  reset: "Your password has been changed. Sign in with the new one.",
};

async function LoginNotice({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const params = await searchParams;
  const key = Object.keys(NOTICES).find((k) => params[k] === "1");
  if (!key) return null;
  return (
    <p role="status" className="mt-5 rounded-[var(--radius-control)] bg-teal-wash px-4 py-3 text-teal-deep">
      {NOTICES[key]}
    </p>
  );
}
