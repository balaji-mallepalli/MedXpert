"use client";

import Link from "next/link";
import { useActionState } from "react";
import { registerDoctor } from "@/app/actions/auth";
import { FormAlert, Input, Select, SubmitButton, type ActionState } from "@/components/form";
import { SPECIALIZATIONS } from "@/lib/constants";

export default function DoctorSignupPage() {
  const [state, action] = useActionState<ActionState, FormData>(registerDoctor, {});

  return (
    <>
      <title>Join as a doctor | MedXpert</title>
      <h1 className="text-3xl font-semibold">Join as a doctor</h1>
      <p className="mt-1 text-ink-soft">After signing up you&apos;ll set your working hours, then patients can book you</p>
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
        <div className="grid gap-5 sm:grid-cols-[1.4fr_1fr]">
          <Input label="Medical registration number" name="licenseNumber" required state={state} />
          <Input label="Years of experience" name="experienceYears" type="number" min={0} max={70} inputMode="numeric" required state={state} />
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
