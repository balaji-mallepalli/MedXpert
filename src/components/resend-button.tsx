"use client";

import { useActionState } from "react";
import { resendVerification } from "@/app/actions/account";
import type { ActionState } from "./form";

export function ResendButton() {
  const [state, action, pending] = useActionState<ActionState>(resendVerification, {});
  return (
    <form action={action} className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
      <button type="submit" className="btn btn-outline btn-sm" disabled={pending}>
        {pending ? "Sending…" : "Resend email"}
      </button>
      {state.error || state.success ? (
        <span role="status" className={`text-ui ${state.error ? "text-alert" : "text-teal-deep"}`}>
          {state.error ?? state.success}
        </span>
      ) : null}
    </form>
  );
}
