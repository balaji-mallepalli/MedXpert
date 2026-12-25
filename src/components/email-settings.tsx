"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { requestEmailChange } from "@/app/actions/account";
import { FormAlert, Input, SubmitButton, type ActionState } from "./form";

/** The email someone signs in with, and a way to change it. */
export function EmailSettings({ email, confirmed, className = "" }: { email: string; confirmed: boolean; className?: string }) {
  const [state, action] = useActionState<ActionState, FormData>(requestEmailChange, {});
  // An unconfirmed address is often a mistyped one, so offer the fix straight away.
  const [open, setOpen] = useState(!confirmed);
  const section = useRef<HTMLElement>(null);
  // This loads after the page, too late for the browser to jump to a #email link by itself.
  useEffect(() => {
    if (window.location.hash === "#email") section.current?.scrollIntoView();
  }, []);
  return (
    <section ref={section} id="email" className={`panel mt-8 scroll-mt-8 p-6 sm:p-7 ${className}`}>
      <h2 className="text-xl font-semibold">Sign-in email</h2>
      <p className="mt-1 [overflow-wrap:anywhere]">
        {email} {confirmed ? null : <span className="text-ink-soft">(not confirmed yet)</span>}
      </p>
      {open ? (
        <form action={action} className="mt-5 space-y-5" noValidate>
          <div className="grid gap-5 sm:grid-cols-2">
            <Input label="New email" name="newEmail" type="email" autoComplete="email" state={state} hint="We'll send a link there to confirm it" />
            <Input label="Your password" name="currentPassword" type="password" autoComplete="current-password" state={state} hint="To confirm it's you" />
          </div>
          <FormAlert state={state} />
          <SubmitButton pending="Sending…" className="btn btn-outline">
            Send confirmation link
          </SubmitButton>
        </form>
      ) : (
        <button type="button" className="btn btn-outline mt-4" onClick={() => setOpen(true)}>
          Change email
        </button>
      )}
    </section>
  );
}
