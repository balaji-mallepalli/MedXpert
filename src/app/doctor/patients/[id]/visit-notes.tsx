"use client";

import { useActionState } from "react";
import { saveVisitNotes } from "@/app/actions/doctor";
import { FormAlert, SubmitButton, type ActionState } from "@/components/form";

export function VisitNotes({ appointmentId, initial }: { appointmentId: string; initial: string }) {
  const [state, action] = useActionState<ActionState, FormData>(saveVisitNotes, {});
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="appointmentId" value={appointmentId} />
      <label htmlFor="doctorNotes" className="label">
        Visit notes
      </label>
      <textarea id="doctorNotes" name="doctorNotes" className="field" maxLength={2000} defaultValue={initial} />
      <FormAlert state={state} />
      <SubmitButton className="btn btn-outline btn-sm" pending="Saving…">
        Save notes
      </SubmitButton>
    </form>
  );
}
