"use client";

import { updateRegistration } from "@/app/actions/doctor";
import { FormAlert, Input, Select, SubmitButton, useEditAction } from "@/components/form";
import { MEDICAL_COUNCILS } from "@/lib/constants";

export function RegistrationForm({
  initial,
}: {
  initial: { licenseNumber: string; registrationCouncil: string; registrationYear: string };
}) {
  const [state, onSubmit, pending] = useEditAction(updateRegistration);
  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <FormAlert state={state} />
      <Select label="Medical council" name="registrationCouncil" defaultValue={initial.registrationCouncil} state={state}>
        <option value="" disabled>
          Choose
        </option>
        {MEDICAL_COUNCILS.map((c) => (
          <option key={c}>{c}</option>
        ))}
      </Select>
      <div className="grid gap-5 sm:grid-cols-[1.4fr_1fr]">
        <Input label="Registration number" name="licenseNumber" defaultValue={initial.licenseNumber} state={state} />
        <Input
          label="Year of registration"
          name="registrationYear"
          type="number"
          min={1950}
          inputMode="numeric"
          defaultValue={initial.registrationYear}
          state={state}
        />
      </div>
      <SubmitButton busy={pending} pending="Sending…" className="btn btn-outline">
        Send for review
      </SubmitButton>
    </form>
  );
}
