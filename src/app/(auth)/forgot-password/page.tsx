import type { Metadata } from "next";
import Link from "next/link";
import { ForgotForm } from "./forgot-form";

export const metadata: Metadata = { title: "Reset your password" };

export default function ForgotPasswordPage() {
  return (
    <>
      <h1 className="text-3xl font-semibold">Reset your password</h1>
      <p className="mt-1 text-ink-soft">We&apos;ll email you a link to choose a new one</p>
      <div className="panel mt-7 p-6 sm:p-7">
        <ForgotForm />
      </div>
      <p className="mt-6 text-ink-soft">
        Remembered it?{" "}
        <Link href="/login" className="link">
          Sign in
        </Link>
      </p>
    </>
  );
}
