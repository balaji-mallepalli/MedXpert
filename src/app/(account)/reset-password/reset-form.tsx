"use client";

import { useActionState } from "react";
import { resetPassword } from "@/app/actions/account";
import { FormAlert, Input, SubmitButton, type ActionState } from "@/components/form";

export function ResetForm({ token }: { token: string }) {
  const [state, action] = useActionState<ActionState, FormData>(resetPassword, {});
  return (
    <form action={action} className="space-y-5" noValidate>
      <FormAlert state={state} />
      <input type="hidden" name="token" value={token} />
      <Input
        label="New password"
        name="password"
        type="password"
        autoComplete="new-password"
        required
        state={state}
        hint="At least 8 characters, with a letter and a number"
      />
      <Input label="Confirm new password" name="confirmPassword" type="password" autoComplete="new-password" required state={state} />
      <SubmitButton pending="Saving…" className="btn btn-primary w-full">
        Save new password
      </SubmitButton>
    </form>
  );
}
