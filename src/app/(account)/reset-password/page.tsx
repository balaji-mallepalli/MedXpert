import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { findToken, tokenProblem } from "@/lib/tokens";
import { ResetForm } from "./reset-form";

export const metadata: Metadata = {
  title: "Choose a new password",
  // The link's token is in the URL; don't send it to other sites.
  referrer: "no-referrer",
  robots: { index: false },
};

export default function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  return (
    <>
      <h1 className="text-3xl font-semibold">Choose a new password</h1>
      <Suspense fallback={<div className="panel mt-7 h-72" />}>
        <Reset searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Reset({ searchParams }: { searchParams: PageProps<"/reset-password">["searchParams"] }) {
  const { token: raw } = await searchParams;
  const token = typeof raw === "string" ? raw : "";
  const row = await findToken(token);

  if (tokenProblem(row, "RESET_PASSWORD")) {
    return (
      <div className="panel mt-7 p-6 sm:p-7">
        <p role="alert" className="font-medium">
          This link has expired or was already used
        </p>
        <p className="mt-1 text-ink-soft">Reset links work for 1 hour, once. Ask for a new one and use the latest email.</p>
        <Link href="/forgot-password" className="btn btn-primary mt-5">
          Send a new link
        </Link>
      </div>
    );
  }

  return (
    <>
      <p className="mt-1 text-ink-soft">For {row!.user.email}. You&apos;ll be signed out everywhere else.</p>
      <div className="panel mt-7 p-6 sm:p-7">
        <ResetForm token={token} />
      </div>
    </>
  );
}
