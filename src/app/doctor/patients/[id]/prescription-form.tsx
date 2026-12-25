"use client";

import { useActionState, useState } from "react";
import { createPrescription } from "@/app/actions/doctor";
import { FormAlert, SubmitButton, type ActionState } from "@/components/form";
import { DoseStrip, doseCode } from "@/components/medical";
import { Plus, X } from "@/components/icons";
import { MEAL_TIMING } from "@/lib/constants";

type Item = {
  key: number;
  medication: string;
  strength: string;
  morning: number;
  afternoon: number;
  night: number;
  timing: keyof typeof MEAL_TIMING;
  durationDays: number;
  instructions: string;
};

const blank = (key: number): Item => ({
  key,
  medication: "",
  strength: "",
  morning: 1,
  afternoon: 0,
  night: 1,
  timing: "AFTER_FOOD",
  durationDays: 5,
  instructions: "",
});

/** Common schedules, written the way they appear on a prescription. */
const PRESETS: [string, number, number, number][] = [
  ["1-0-0", 1, 0, 0],
  ["0-0-1", 0, 0, 1],
  ["1-0-1", 1, 0, 1],
  ["1-1-1", 1, 1, 1],
];

export function PrescriptionForm({
  patientId,
  appointments,
  defaultAppointmentId,
}: {
  patientId: string;
  appointments: { id: string; label: string }[];
  defaultAppointmentId?: string;
}) {
  const [state, action] = useActionState<ActionState, FormData>(createPrescription, {});
  // Row keys are derived from the rows themselves so server and client render the same ids.
  const [items, setItems] = useState<Item[]>(() => [blank(0)]);
  const nextRow = (list: Item[]) => blank(Math.max(0, ...list.map((i) => i.key)) + 1);
  const [diagnosis, setDiagnosis] = useState("");
  const [advice, setAdvice] = useState("");
  const [appointmentId, setAppointmentId] = useState(defaultAppointmentId ?? appointments[0]?.id ?? "");
  const errors = state.fieldErrors ?? {};
  // Clear the form once after each successful save (adjusting state during render, not in an effect).
  const [handled, setHandled] = useState(state);
  if (state !== handled) {
    setHandled(state);
    if (state.success) {
      setItems([nextRow(items)]);
      setDiagnosis("");
      setAdvice("");
    }
  }

  const update = (key: number, patch: Partial<Item>) =>
    setItems((list) => list.map((i) => (i.key === key ? { ...i, ...patch } : i)));

  const payload = JSON.stringify({
    patientId,
    appointmentId,
    diagnosis,
    advice,
    items: items.map(({ medication, strength, morning, afternoon, night, timing, durationDays, instructions }) => ({
      medication, strength, morning, afternoon, night, timing, durationDays, instructions,
    })),
  });

  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="payload" value={payload} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="diagnosis" className="label">
            Diagnosis <span className="font-normal text-ink-soft">(shown to the patient)</span>
          </label>
          <input id="diagnosis" className="field" maxLength={300} value={diagnosis} onChange={(e) => setDiagnosis(e.target.value)} />
        </div>
        <div>
          <label htmlFor="appointmentId" className="label">
            For visit
          </label>
          <select id="appointmentId" className="field" value={appointmentId} onChange={(e) => setAppointmentId(e.target.value)}>
            <option value="">Not linked to a visit</option>
            {appointments.map((a) => (
              <option key={a.id} value={a.id}>
                {a.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <fieldset className="space-y-3">
        <legend className="label">Medicines</legend>
        {items.map((item, index) => (
          <div key={item.key} className="rounded-[var(--radius-control)] border border-line p-4">
            <div className="flex items-start gap-3">
              <div className="grid flex-1 gap-3 sm:grid-cols-[1fr_8rem]">
                <div>
                  <label htmlFor={`med-${item.key}`} className="sr-only">
                    Medicine {index + 1}
                  </label>
                  <input
                    id={`med-${item.key}`}
                    className="field"
                    placeholder="Medicine name"
                    value={item.medication}
                    aria-invalid={Boolean(errors[`items.${index}.medication`])}
                    onChange={(e) => update(item.key, { medication: e.target.value })}
                  />
                  {errors[`items.${index}.medication`] ? <p className="error-text">{errors[`items.${index}.medication`]}</p> : null}
                </div>
                <div>
                  <label htmlFor={`str-${item.key}`} className="sr-only">
                    Strength
                  </label>
                  <input
                    id={`str-${item.key}`}
                    className="field"
                    placeholder="500 mg"
                    value={item.strength}
                    onChange={(e) => update(item.key, { strength: e.target.value })}
                  />
                </div>
              </div>
              {items.length > 1 ? (
                <button
                  type="button"
                  className="btn btn-outline btn-sm mt-1 px-2"
                  onClick={() => setItems((l) => l.filter((i) => i.key !== item.key))}
                  aria-label={`Remove medicine ${index + 1}`}
                >
                  <X size={16} />
                </button>
              ) : null}
            </div>

            <div className="mt-4 flex flex-wrap items-end gap-x-6 gap-y-4">
              <div>
                <p className="mb-1.5 text-meta font-medium">Doses: {doseCode(item)}</p>
                <div className="flex flex-wrap items-center gap-3">
                  <DoseStrip dose={item} compact />
                  <div className="grid grid-cols-[repeat(3,auto)] gap-2">
                    {(["morning", "afternoon", "night"] as const).map((slot) => (
                      <label key={slot} className="flex flex-col items-center text-caption text-ink-soft capitalize">
                        <select
                          className="field min-h-10 w-16 px-1.5 py-1 text-center text-ui"
                          value={item[slot]}
                          onChange={(e) => update(item.key, { [slot]: Number(e.target.value) })}
                        >
                          {[0, 1, 2, 3, 4].map((n) => (
                            <option key={n}>{n}</option>
                          ))}
                        </select>
                        {slot}
                      </label>
                    ))}
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {PRESETS.map(([label, m, a, n]) => (
                    <button
                      key={label}
                      type="button"
                      onClick={() => update(item.key, { morning: m, afternoon: a, night: n })}
                      className={`min-h-9 rounded-md border px-3 text-meta font-medium tnum ${
                        doseCode(item) === label ? "border-teal bg-teal-wash text-teal-deep" : "border-line text-ink-soft hover:border-ink-faint"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {errors[`items.${index}.morning`] ? <p className="error-text">{errors[`items.${index}.morning`]}</p> : null}
              </div>
              <div>
                <label htmlFor={`timing-${item.key}`} className="mb-1.5 block text-meta font-medium">
                  When
                </label>
                <select
                  id={`timing-${item.key}`}
                  className="field"
                  value={item.timing}
                  onChange={(e) => update(item.key, { timing: e.target.value as Item["timing"] })}
                >
                  {Object.entries(MEAL_TIMING).map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor={`days-${item.key}`} className="mb-1.5 block text-meta font-medium">
                  Days
                </label>
                <input
                  id={`days-${item.key}`}
                  type="number"
                  min={1}
                  max={365}
                  className="field w-24 tnum"
                  value={item.durationDays}
                  onChange={(e) => update(item.key, { durationDays: Number(e.target.value) })}
                />
              </div>
              <div className="min-w-48 flex-1">
                <label htmlFor={`ins-${item.key}`} className="mb-1.5 block text-meta font-medium">
                  Instructions
                </label>
                <input
                  id={`ins-${item.key}`}
                  className="field"
                  placeholder="Optional"
                  maxLength={200}
                  value={item.instructions}
                  onChange={(e) => update(item.key, { instructions: e.target.value })}
                />
              </div>
            </div>
          </div>
        ))}
        {items.length < 15 ? (
          <button type="button" className="btn btn-outline btn-sm" onClick={() => setItems((l) => [...l, nextRow(l)])}>
            <Plus size={16} /> Add medicine
          </button>
        ) : null}
      </fieldset>

      <div>
        <label htmlFor="advice" className="label">
          Advice <span className="font-normal text-ink-soft">(optional)</span>
        </label>
        <textarea
          id="advice"
          className="field"
          maxLength={1000}
          value={advice}
          onChange={(e) => setAdvice(e.target.value)}
          placeholder="Rest, fluids, when to come back"
        />
      </div>
      <FormAlert state={state} />
      <SubmitButton pending="Saving…">Save prescription</SubmitButton>
    </form>
  );
}
