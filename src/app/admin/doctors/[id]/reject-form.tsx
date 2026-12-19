"use client";

import { useActionState } from "react";
import { rejectDoctor } from "@/app/actions/admin";
import { Field, SubmitButton, type ActionState } from "@/components/form";

export function RejectForm({ doctorId, approved }: { doctorId: string; approved: boolean }) {
  const [state, action] = useActionState<ActionState, FormData>(rejectDoctor, {});
  const error = state.fieldErrors?.note;
  return (
    <form action={action} className="panel p-6">
      <input type="hidden" name="doctorId" value={doctorId} />
      <h2 className="text-xl font-semibold">{approved ? "Suspend" : "Mark not verified"}</h2>
      <p className="mt-1 mb-4 text-ui text-ink-soft">
        {approved
          ? "The doctor disappears from search. Existing bookings stay."
          : "The doctor sees your reason and can correct their details."}
      </p>
      <Field label="Reason shown to the doctor" name="note" error={error}>
        <textarea
          id="note"
          name="note"
          className="field"
          rows={3}
          defaultValue={state.values?.note}
          key={state.values?.note ?? ""}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? "note-error" : undefined}
          placeholder="For example: the registration number isn't on the register for this council"
        />
      </Field>
      <SubmitButton pending="Saving…" className="btn btn-danger mt-4">
        {approved ? "Suspend doctor" : "Mark not verified"}
      </SubmitButton>
    </form>
  );
}
