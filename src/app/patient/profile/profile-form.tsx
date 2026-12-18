"use client";

import { updatePatientProfile } from "@/app/actions/patient";
import { Field, FormAlert, Input, Select, SubmitButton, useEditAction } from "@/components/form";
import { BLOOD_GROUPS } from "@/lib/constants";

type Initial = Record<"name" | "phone" | "dateOfBirth" | "gender" | "bloodGroup" | "allergies" | "conditions", string>;

export function ProfileForm({ email, initial }: { email: string; initial: Initial }) {
  const [state, onSubmit, pending] = useEditAction(updatePatientProfile);
  const e = state.fieldErrors ?? {};

  return (
    <form onSubmit={onSubmit} className="panel max-w-2xl space-y-5 p-6 sm:p-7" noValidate>
      <Input label="Full name" name="name" autoComplete="name" defaultValue={initial.name} state={state} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Email" name="email" hint="Contact support to change your sign-in email.">
          <input id="email" className="field bg-paper text-ink-soft" value={email} readOnly />
        </Field>
        <Input label="Phone" name="phone" type="tel" autoComplete="tel" defaultValue={initial.phone} state={state} />
      </div>
      <div className="grid gap-5 sm:grid-cols-3">
        <Input label="Date of birth" name="dateOfBirth" type="date" defaultValue={initial.dateOfBirth} state={state} />
        <Select label="Gender" name="gender" defaultValue={initial.gender} state={state}>
          <option value="FEMALE">Female</option>
          <option value="MALE">Male</option>
          <option value="OTHER">Other</option>
        </Select>
        <Select label="Blood group" name="bloodGroup" defaultValue={initial.bloodGroup} state={state}>
          <option value="">Not sure</option>
          {BLOOD_GROUPS.map((g) => (
            <option key={g}>{g}</option>
          ))}
        </Select>
      </div>
      <Field label="Allergies" name="allergies" error={e.allergies} hint="Medicines, foods or anything else. Leave empty if none.">
        <textarea id="allergies" name="allergies" className="field" maxLength={500} defaultValue={initial.allergies} />
      </Field>
      <Field label="Long-term conditions" name="conditions" error={e.conditions} hint="For example: type 2 diabetes, asthma.">
        <textarea id="conditions" name="conditions" className="field" maxLength={500} defaultValue={initial.conditions} />
      </Field>
      <FormAlert state={state} />
      <SubmitButton pending="Saving…" busy={pending}>Save profile</SubmitButton>
    </form>
  );
}
