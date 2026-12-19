"use client";

import Link from "next/link";
import { useActionState } from "react";
import { registerPatient } from "@/app/actions/auth";
import { Checkbox, FormAlert, Input, Select, SubmitButton, type ActionState } from "@/components/form";

export default function PatientSignupPage() {
  const [state, action] = useActionState<ActionState, FormData>(registerPatient, {});

  return (
    <>
      <title>Create a patient account | MedXpert</title>
      <h1 className="text-3xl font-semibold">Create a patient account</h1>
      <p className="mt-1 text-ink-soft">You&apos;ll be able to book doctors as soon as you&apos;re in</p>
      <form action={action} className="panel mt-7 space-y-5 p-6 sm:p-7" noValidate>
        <FormAlert state={state} />
        <Input label="Full name" name="name" autoComplete="name" required state={state} />
        <Input label="Email" name="email" type="email" autoComplete="email" required state={state} />
        <Input label="Phone" name="phone" type="tel" autoComplete="tel" required state={state} />
        <div className="grid gap-5 sm:grid-cols-2">
          <Input label="Date of birth" name="dateOfBirth" type="date" autoComplete="bday" required state={state} />
          <Select label="Gender" name="gender" required state={state} defaultValue="">
            <option value="" disabled>
              Choose
            </option>
            <option value="FEMALE">Female</option>
            <option value="MALE">Male</option>
            <option value="OTHER">Other</option>
          </Select>
        </div>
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
        <Checkbox name="healthConsent" state={state}>
          I consent to MedXpert storing my health information (appointments, prescriptions, reports and symptom checks) and
          sharing it with the doctors I book, to provide this service. I can withdraw by deleting my account.
        </Checkbox>
        <SubmitButton pending="Creating account…" className="btn btn-primary w-full">
          Create account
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
