"use client";

import { useActionState } from "react";
import { requestPasswordReset } from "@/app/actions/account";
import { FormAlert, Input, SubmitButton, type ActionState } from "@/components/form";

export function ForgotForm() {
  const [state, action] = useActionState<ActionState, FormData>(requestPasswordReset, {});
  return (
    <form action={action} className="space-y-5" noValidate>
      <FormAlert state={state} />
      <Input label="Email" name="email" type="email" autoComplete="email" required state={state} />
      <SubmitButton pending="Sending…" className="btn btn-primary w-full">
        {state.success ? "Send another link" : "Email me a link"}
      </SubmitButton>
    </form>
  );
}
