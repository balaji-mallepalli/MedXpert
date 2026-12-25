"use client";

import { useActionState } from "react";
import { deleteDoctorAccount } from "@/app/actions/doctor";
import { Input, SubmitButton, type ActionState } from "@/components/form";

export function DeleteAccount({ upcoming }: { upcoming: number }) {
  const [state, action] = useActionState<ActionState, FormData>(deleteDoctorAccount, {});
  const visits = `${upcoming} upcoming ${upcoming === 1 ? "visit" : "visits"}`;
  return (
    <form
      action={action}
      onSubmit={(e) => {
        const cancels = upcoming ? ` This cancels ${visits}.` : "";
        if (!window.confirm(`Delete your account?${cancels} This can't be undone.`)) e.preventDefault();
      }}
      className="panel mt-8 max-w-3xl border-alert/30 p-6 sm:p-7"
    >
      <h2 className="text-xl font-semibold text-alert">Delete my account</h2>
      <div className="mt-2 mb-5 max-w-prose space-y-2 text-ui text-ink-soft">
        <p>
          Removes your email, phone, clinic, fee and bio, and patients can no longer find or book you.
          {upcoming ? ` Your ${visits} will be cancelled, and we'll email those patients.` : ""}
        </p>
        <p>
          Past visits, prescriptions and reports stay with your patients, showing your name, specialization and
          registration. You won&apos;t be able to open them any more.
        </p>
      </div>
      <div className="max-w-sm">
        <Input
          label="Your password"
          name="password"
          type="password"
          autoComplete="current-password"
          state={state}
          hint="To confirm it's you"
        />
      </div>
      <SubmitButton pending="Deleting…" className="btn btn-danger mt-4">
        Delete my account
      </SubmitButton>
    </form>
  );
}
