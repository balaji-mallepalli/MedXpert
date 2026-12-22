"use client";

import { useActionState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { login } from "@/app/actions/auth";
import { Field, FormAlert, SubmitButton, type ActionState } from "@/components/form";

export function LoginForm() {
  const [state, action] = useActionState<ActionState, FormData>(login, {});
  const next = useSearchParams().get("next") ?? "";
  const e = state.fieldErrors ?? {};

  return (
    <form action={action} className="space-y-5" noValidate>
      <FormAlert state={state} />
      <input type="hidden" name="next" value={next} />
      <Field label="Email" name="email" error={e.email}>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          className="field"
          defaultValue={state.values?.email}
          aria-invalid={Boolean(e.email)}
          aria-describedby={e.email ? "email-error" : undefined}
        />
      </Field>
      <Field label="Password" name="password" error={e.password}>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="field"
          aria-invalid={Boolean(e.password)}
          aria-describedby={e.password ? "password-error" : undefined}
        />
      </Field>
      <p className="-mt-2 text-right text-ui">
        <Link href="/forgot-password" className="link">
          Forgot your password?
        </Link>
      </p>
      <SubmitButton pending="Signing in…" className="btn btn-primary w-full">
        Sign in
      </SubmitButton>
    </form>
  );
}
