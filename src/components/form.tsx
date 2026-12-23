"use client";

import { startTransition, useActionState, type FormEvent, type ReactNode } from "react";
import { useFormStatus } from "react-dom";

export type ActionState = {
  error?: string;
  fieldErrors?: Record<string, string>;
  success?: string;
  values?: Record<string, string>;
  /** Booked visits the user has to decide about before the form can go through. */
  visits?: { id: string; label: string }[];
};

/**
 * For edit forms: submits through the action without React's automatic form
 * reset, so a validation error doesn't throw away what the user typed.
 */
export function useEditAction(
  action: (state: ActionState, formData: FormData) => Promise<ActionState>,
): [ActionState, (e: FormEvent<HTMLFormElement>) => void, boolean] {
  const [state, dispatch, pending] = useActionState(action, {});
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    startTransition(() => dispatch(formData));
  };
  return [state, onSubmit, pending];
}

export function SubmitButton({
  children,
  pending: pendingLabel,
  className = "btn btn-primary",
  busy,
}: {
  children: ReactNode;
  pending?: string;
  className?: string;
  /** Pass when the form submits via onSubmit rather than action. */
  busy?: boolean;
}) {
  const status = useFormStatus();
  const pending = busy ?? status.pending;
  return (
    <button type="submit" className={className} disabled={pending} aria-busy={pending}>
      {pending && pendingLabel ? pendingLabel : children}
    </button>
  );
}

export function FormAlert({ state }: { state: ActionState }) {
  if (state.error)
    return (
      <p role="alert" className="rounded-[var(--radius-control)] bg-alert-wash px-3.5 py-2.5 text-ui text-alert">
        {state.error}
      </p>
    );
  if (state.success)
    return (
      <p role="status" className="rounded-[var(--radius-control)] bg-teal-wash px-3.5 py-2.5 text-ui text-teal-deep">
        {state.success}
      </p>
    );
  return null;
}

export function Input({
  label,
  name,
  state,
  hint,
  defaultValue,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { label: string; name: string; state: ActionState; hint?: string }) {
  const error = state.fieldErrors?.[name];
  const value = state.values?.[name] ?? defaultValue;
  return (
    <Field label={label} name={name} error={error} hint={hint}>
      <input
        id={name}
        name={name}
        className="field"
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${name}-error` : undefined}
        {...props}
        defaultValue={value}
        key={String(value ?? "")}
      />
    </Field>
  );
}

/** A checkbox the user must tick themselves, like consent. Stays ticked if the form comes back with errors. */
export function Checkbox({ name, state, children }: { name: string; state: ActionState; children: ReactNode }) {
  const error = state.fieldErrors?.[name];
  const checked = state.values?.[name] === "on";
  return (
    <div>
      <label htmlFor={name} className="flex cursor-pointer items-start gap-3 text-ui">
        <input
          id={name}
          name={name}
          type="checkbox"
          defaultChecked={checked}
          key={String(checked)}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${name}-error` : undefined}
          className="mt-0.5 size-5 shrink-0 accent-[var(--color-teal)]"
        />
        <span>{children}</span>
      </label>
      {error ? (
        <p id={`${name}-error`} className="error-text">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function Select({
  label,
  name,
  state,
  hint,
  children,
  defaultValue,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement> & { label: string; name: string; state: ActionState; hint?: string }) {
  const error = state.fieldErrors?.[name];
  const value = state.values?.[name] ?? defaultValue;
  return (
    <Field label={label} name={name} error={error} hint={hint}>
      <select
        id={name}
        name={name}
        className="field"
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${name}-error` : undefined}
        {...props}
        defaultValue={value}
        key={String(value ?? "")}
      >
        {children}
      </select>
    </Field>
  );
}

/** Label + input wrapper that wires up the error message for screen readers. */
export function Field({
  label,
  name,
  error,
  hint,
  children,
}: {
  label: string;
  name: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={name} className="label">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${name}-error`} className="error-text">
          {error}
        </p>
      ) : hint ? (
        <p className="hint">{hint}</p>
      ) : null}
    </div>
  );
}

/** A submit button that asks before doing something that can't be undone. */
export function ConfirmButton({
  children,
  message,
  className = "btn btn-danger btn-sm",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { message: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      className={className}
      disabled={pending}
      onClick={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
      {...props}
    >
      {children}
    </button>
  );
}
