"use client";

import { useActionState } from "react";
import { deletePatientAccount } from "@/app/actions/patient";
import { Input, SubmitButton, type ActionState } from "@/components/form";

export function YourData() {
  const [state, action] = useActionState<ActionState, FormData>(deletePatientAccount, {});
  return (
    <section className="mt-12 max-w-2xl space-y-6" aria-labelledby="your-data">
      <h2 id="your-data" className="text-xl font-semibold">
        Your data
      </h2>

      <div className="panel p-6">
        <h3 className="font-medium">Download my data</h3>
        <p className="mt-1 mb-4 text-ui text-ink-soft">
          Your profile, appointments, prescriptions, report list, symptom checks, assistant chats and who opened your records,
          in one file.
        </p>
        <a href="/api/export" download className="btn btn-outline">
          Download my data
        </a>
      </div>

      <form
        action={action}
        onSubmit={(e) => {
          if (!window.confirm("Delete your account and all your data? This can't be undone.")) e.preventDefault();
        }}
        className="panel border-alert/30 p-6"
      >
        <h3 className="font-medium text-alert">Delete my account</h3>
        <p className="mt-1 mb-4 text-ui text-ink-soft">
          Removes your account, appointments, prescriptions, reports and chats for good. Your doctors will no longer see
          them, and your upcoming appointments are removed from their schedules.
        </p>
        <Input
          label="Your password"
          name="password"
          type="password"
          autoComplete="current-password"
          state={state}
          hint="To confirm it's you"
        />
        <SubmitButton pending="Deleting…" className="btn btn-danger mt-4">
          Delete my account
        </SubmitButton>
      </form>
    </section>
  );
}
