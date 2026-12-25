import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getCurrentUser, homeFor } from "@/lib/auth";

export const metadata: Metadata = { title: "Email confirmation", robots: { index: false } };

const COPY = {
  ok: { title: "Your email is confirmed", body: "Thanks. You can now book doctors and get messages about your appointments." },
  changed: { title: "Your email has been changed", body: "Sign in with the new address from now on. Your password is the same." },
  expired: {
    title: "This link has expired",
    body: "Confirmation links work for 24 hours. Sign in and use Resend email in the banner at the top to get a new one.",
  },
  invalid: {
    title: "This link doesn't work",
    body: "It may have been copied incompletely, or replaced by a newer one. Sign in and use Resend email in the banner at the top.",
  },
} as const;

export default function EmailConfirmedPage({ searchParams }: PageProps<"/email-confirmed">) {
  return (
    <Suspense fallback={<div className="panel h-48" />}>
      <Result searchParams={searchParams} />
    </Suspense>
  );
}

async function Result({ searchParams }: { searchParams: PageProps<"/email-confirmed">["searchParams"] }) {
  const { status } = await searchParams;
  const key = status === "ok" || status === "changed" || status === "expired" ? status : "invalid";
  const user = await getCurrentUser();
  return (
    <>
      <h1 className="text-3xl font-semibold">{COPY[key].title}</h1>
      <p className="mt-2 text-ink-soft">{COPY[key].body}</p>
      <Link href={user ? homeFor(user.role) : "/login"} className="btn btn-primary mt-7">
        {user ? "Go to MedXpert" : "Sign in"}
      </Link>
    </>
  );
}
