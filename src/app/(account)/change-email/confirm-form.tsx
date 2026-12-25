"use client";

import { useActionState } from "react";
import { confirmEmailChange } from "@/app/actions/account";
import { FormAlert, SubmitButton, type ActionState } from "@/components/form";

export function ConfirmForm({ token }: { token: string }) {
  const [state, action] = useActionState<ActionState, FormData>(confirmEmailChange, {});
  return (
    <form action={action} className="mt-5 space-y-4">
      <input type="hidden" name="token" value={token} />
      <FormAlert state={state} />
      <SubmitButton pending="Changing…">Use this email</SubmitButton>
    </form>
  );
}
