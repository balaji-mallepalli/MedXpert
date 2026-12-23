"use client";

import { useEffect, useRef } from "react";
import { addTimeOff } from "@/app/actions/doctor";
import { FormAlert, Input, SubmitButton, useEditAction } from "@/components/form";

export function TimeOffForm({ today }: { today: string }) {
  const [state, onSubmit, pending] = useEditAction(addTimeOff);
  const formRef = useRef<HTMLFormElement>(null);
  const { visits } = state;

  useEffect(() => {
    if (state.success) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} onSubmit={onSubmit} className="space-y-5" noValidate>
      <div className="grid gap-5 sm:grid-cols-2">
        <Input label="First day off" name="from" type="date" min={today} state={state} />
        <Input label="Last day off" name="to" type="date" min={today} state={state} hint="Leave empty for a single day" />
      </div>
      {visits?.length ? (
        <fieldset className="rounded-[var(--radius-control)] border border-line p-4" role="alert">
          <legend className="px-1 font-medium">
            {visits.length === 1 ? "1 visit is booked then" : `${visits.length} visits are booked then`}
          </legend>
          <ul className="mb-4 max-h-48 space-y-1 overflow-y-auto text-ui tnum">
            {visits.map((v) => (
              <li key={v.id}>
                <input type="hidden" name="visitId" value={v.id} />
                {v.label}
              </li>
            ))}
          </ul>
          <div className="space-y-2">
            <label className="flex items-center gap-3">
              <input type="radio" name="booked" value="cancel" className="size-4 accent-[var(--color-teal)]" />
              {visits.length === 1 ? "Cancel it and email the patient" : "Cancel them and email the patients"}
            </label>
            <label className="flex items-center gap-3">
              <input type="radio" name="booked" value="keep" className="size-4 accent-[var(--color-teal)]" />
              {visits.length === 1 ? "Keep it, I'll still see this patient" : "Keep them, I'll still see these patients"}
            </label>
          </div>
          {state.fieldErrors?.booked ? <p className="error-text">{state.fieldErrors.booked}</p> : null}
        </fieldset>
      ) : null}
      <FormAlert state={state} />
      <SubmitButton busy={pending} pending="Adding…" className="btn btn-outline">
        Add days off
      </SubmitButton>
    </form>
  );
}
