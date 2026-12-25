import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getCurrentUser, homeFor } from "@/lib/auth";
import { findToken, tokenProblem } from "@/lib/tokens";
import { ConfirmForm } from "./confirm-form";

export const metadata: Metadata = {
  title: "Confirm your new email",
  // The link's token is in the URL; don't send it to other sites.
  referrer: "no-referrer",
  robots: { index: false },
};

export default function ChangeEmailPage({ searchParams }: PageProps<"/change-email">) {
  return (
    <>
      <h1 className="text-3xl font-semibold">Confirm your new email</h1>
      <Suspense fallback={<div className="panel mt-7 h-48" />}>
        <Confirm searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Confirm({ searchParams }: { searchParams: PageProps<"/change-email">["searchParams"] }) {
  const { token: raw } = await searchParams;
  const token = typeof raw === "string" ? raw : "";
  const [row, me] = await Promise.all([findToken(token), getCurrentUser()]);

  if (!row || tokenProblem(row, "CHANGE_EMAIL")) {
    return (
      <Notice
        title="This link has expired or was already used"
        body="Links to change your email work for 1 hour, once. You can ask for a new one on your profile."
        href={me ? homeFor(me.role) : "/login"}
        button={me ? "Go to MedXpert" : "Sign in"}
      />
    );
  }
  // Only the account's owner can finish. If the address was mistyped, whoever gets the link can't use it.
  if (!me) {
    return (
      <Notice
        title="Sign in to finish"
        body="Use the email and password you sign in with now. We'll bring you back here."
        href={`/login?next=${encodeURIComponent(`/change-email?token=${token}`)}`}
        button="Sign in"
      />
    );
  }
  if (me.id !== row.userId) {
    return (
      <Notice
        title="This link is for a different account"
        body="Sign out, then open the link again and sign in to the account you're changing."
        href={homeFor(me.role)}
        button="Go to MedXpert"
      />
    );
  }
  return (
    <div className="panel mt-7 p-6 sm:p-7">
      <p className="[overflow-wrap:anywhere]">
        From now on you&apos;ll sign in and get your messages at <strong className="font-medium">{row.newEmail}</strong> instead of{" "}
        {me.email}.
      </p>
      <ConfirmForm token={token} />
    </div>
  );
}

function Notice({ title, body, href, button }: { title: string; body: string; href: string; button: string }) {
  return (
    <div className="panel mt-7 p-6 sm:p-7">
      <p className="font-medium">{title}</p>
      <p className="mt-1 text-ink-soft">{body}</p>
      <Link href={href} className="btn btn-primary mt-5">
        {button}
      </Link>
    </div>
  );
}
