"use client";

import { unstable_rethrow } from "next/navigation";
import { useEffect, useRef } from "react";
import { FormAlert, Input, Select, SubmitButton, useEditAction, type ActionState } from "./form";
import { RECORD_TYPES } from "@/lib/constants";
import { shrinkImage } from "@/lib/shrink-image";
import { fileProblem } from "@/lib/uploads";

/** Shared by patients (own records) and doctors (adding to a patient's chart). */
export function RecordUpload({
  action,
  today,
  patientId,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  today: string;
  patientId?: string;
}) {
  const [state, onSubmit, pending] = useEditAction(async (previous, formData) => {
    // Check before sending: an oversized request is refused before the server can explain why.
    const chosen = formData.get("file");
    if (chosen instanceof File) formData.set("file", await shrinkImage(chosen));
    const problem = fileProblem(formData.get("file"));
    if (problem) return { fieldErrors: { file: problem } };
    try {
      return await action(previous, formData);
    } catch (err) {
      unstable_rethrow(err); // redirects, such as to sign in
      return { error: "The upload didn't go through. Check your connection, reload the page and try again." };
    }
  });
  const formRef = useRef<HTMLFormElement>(null);
  const fileError = state.fieldErrors?.file;

  useEffect(() => {
    if (state.success) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} onSubmit={onSubmit} className="space-y-4" noValidate>
      {patientId ? <input type="hidden" name="patientId" value={patientId} /> : null}
      <div>
        <label htmlFor="file" className="label">
          File
        </label>
        <input
          id="file"
          name="file"
          type="file"
          accept="application/pdf,image/png,image/jpeg,image/webp"
          required
          aria-invalid={Boolean(fileError)}
          aria-describedby={fileError ? "file-error" : "file-hint"}
          className="field file:mr-3 file:rounded-md file:border-0 file:bg-teal-wash file:px-3 file:py-1.5 file:font-medium file:text-teal-deep"
        />
        {fileError ? (
          <p id="file-error" className="error-text">
            {fileError}
          </p>
        ) : (
          <p id="file-hint" className="hint">
            PDF up to 4 MB, or an image. Large photos are made smaller to fit.
          </p>
        )}
      </div>
      <Input label="Title" name="title" required maxLength={120} state={state} placeholder="For example: Blood test, full panel" />
      <div className="grid gap-4 sm:grid-cols-2">
        <Select label="Type" name="type" state={state} defaultValue="LAB_REPORT">
          {Object.entries(RECORD_TYPES).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>
        <Input label="Date on the report" name="recordDate" type="date" max={today} defaultValue={today} state={state} />
      </div>
      <div>
        <label htmlFor="description" className="label">
          Notes <span className="font-normal text-ink-soft">(optional)</span>
        </label>
        <textarea id="description" name="description" maxLength={1000} className="field" defaultValue={state.values?.description} />
      </div>
      <FormAlert state={state} />
      <SubmitButton pending="Uploading…" busy={pending}>Upload record</SubmitButton>
    </form>
  );
}
