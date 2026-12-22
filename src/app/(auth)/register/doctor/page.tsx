"use client";

import Link from "next/link";
import { useActionState } from "react";
import { registerDoctor } from "@/app/actions/auth";
import { ClinicFields } from "@/components/clinic-fields";
import { Checkbox, FormAlert, Input, Select, SubmitButton, type ActionState } from "@/components/form";
import { MEDICAL_COUNCILS, SPECIALIZATIONS } from "@/lib/constants";

export default function DoctorSignupPage() {
  const [state, action] = useActionState<ActionState, FormData>(registerDoctor, {});

  return (
    <>
      <title>Join as a doctor | MedXpert</title>
      <h1 className="text-3xl font-semibold">Join as a doctor</h1>
      <p className="mt-1 text-ink-soft">We check your registration with your medical council before patients can book you</p>
      <form action={action} className="panel mt-7 space-y-5 p-6 sm:p-7" noValidate>
        <FormAlert state={state} />
        <Input label="Full name" name="name" autoComplete="name" required state={state} hint="Without the “Dr.”; we add it" />
        <Input label="Email" name="email" type="email" autoComplete="email" required state={state} />
        <Input label="Phone" name="phone" type="tel" autoComplete="tel" required state={state} />
        <Select label="Specialization" name="specialization" required state={state} defaultValue="">
          <option value="" disabled>
            Choose
          </option>
          {SPECIALIZATIONS.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </Select>
        <fieldset className="space-y-5">
          <legend className="font-display text-lg font-semibold">Medical registration</legend>
          <p className="-mt-3 text-meta text-ink-soft">
            As shown on your registration certificate. We check it on the Indian Medical Register.
          </p>
          <Select label="Medical council" name="registrationCouncil" required state={state} defaultValue="">
            <option value="" disabled>
              Choose
            </option>
            {MEDICAL_COUNCILS.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </Select>
          <div className="grid gap-5 sm:grid-cols-[1.4fr_1fr]">
            <Input label="Registration number" name="licenseNumber" required state={state} />
            <Input
              label="Year of registration"
              name="registrationYear"
              type="number"
              min={1950}
              inputMode="numeric"
              required
              state={state}
            />
          </div>
        </fieldset>
        <fieldset className="space-y-5">
          <legend className="font-display text-lg font-semibold">Where you see patients</legend>
          <ClinicFields state={state} />
        </fieldset>
        <Input label="Years of experience" name="experienceYears" type="number" min={0} max={70} inputMode="numeric" required state={state} />
        <Input
          label="Password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          state={state}
          hint="At least 8 characters, with a letter and a number"
        />
        <Input label="Confirm password" name="confirmPassword" type="password" autoComplete="new-password" required state={state} />
        <Checkbox name="acceptTerms" state={state}>
          I agree to the{" "}
          <Link href="/terms" className="link" target="_blank">
            terms of use
          </Link>{" "}
          and{" "}
          <Link href="/privacy" className="link" target="_blank">
            privacy policy
          </Link>
        </Checkbox>
        <SubmitButton pending="Creating account…" className="btn btn-primary w-full">
          Create doctor account
        </SubmitButton>
      </form>
      <p className="mt-6 text-ink-soft">
        Already have an account?{" "}
        <Link href="/login" className="link">
          Sign in
        </Link>
      </p>
    </>
  );
}
