"use client";

import { updateDoctorProfile } from "@/app/actions/doctor";
import { ClinicFields } from "@/components/clinic-fields";
import { Field, FormAlert, Input, Select, SubmitButton, useEditAction } from "@/components/form";
import { SPECIALIZATIONS } from "@/lib/constants";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const DAY_FULL = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
// Monday first, the way clinic rotas are usually written.
const ORDER = [1, 2, 3, 4, 5, 6, 0];

type Initial = {
  name: string;
  phone: string;
  specialization: string;
  experienceYears: string;
  consultationFee: string;
  bio: string;
  clinicName: string;
  clinicAddress: string;
  city: string;
  workDays: number[];
  workStart: string;
  workEnd: string;
  breakStart: string;
  breakEnd: string;
  slotMinutes: string;
  acceptingNew: boolean;
};

export function DoctorProfileForm({ email, timezone, initial }: { email: string; timezone: string; initial: Initial }) {
  const [state, onSubmit, pending] = useEditAction(updateDoctorProfile);
  const e = state.fieldErrors ?? {};

  return (
    <form onSubmit={onSubmit} className="max-w-3xl space-y-8" noValidate>
      <section className="panel space-y-5 p-6 sm:p-7">
        <h2 className="text-xl font-semibold">Working hours</h2>
        <fieldset>
          <legend className="label">Days you see patients</legend>
          <div className="flex flex-wrap gap-2">
            {ORDER.map((n) => (
              <label key={n} className="cursor-pointer">
                <input type="checkbox" name="workDays" value={n} defaultChecked={initial.workDays.includes(n)} aria-label={DAY_FULL[n]} className="peer sr-only" />
                <span className="inline-block w-14 rounded-[var(--radius-control)] border border-line py-2 text-center font-medium text-ink-soft peer-checked:border-teal peer-checked:bg-teal peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-teal">
                  {DAYS[n]}
                </span>
              </label>
            ))}
          </div>
          {e.workDays ? <p className="error-text">{e.workDays}</p> : null}
        </fieldset>
        <div className="grid gap-5 sm:grid-cols-3">
          <Input label="Start" name="workStart" type="time" defaultValue={initial.workStart} state={state} />
          <Input label="End" name="workEnd" type="time" defaultValue={initial.workEnd} state={state} />
          <Select label="Appointment length" name="slotMinutes" defaultValue={initial.slotMinutes} state={state}>
            {[15, 20, 30, 45, 60].map((m) => (
              <option key={m} value={m}>
                {m} minutes
              </option>
            ))}
          </Select>
        </div>
        <div className="grid gap-5 sm:grid-cols-3">
          <Input label="Break starts" name="breakStart" type="time" defaultValue={initial.breakStart} state={state} hint="Optional, such as lunch" />
          <Input label="Break ends" name="breakEnd" type="time" defaultValue={initial.breakEnd} state={state} />
        </div>
        <p className="hint">Times are in {timezone.replace("_", " ")}. Existing bookings stay as they are if you change your hours.</p>
        <label className="flex items-center gap-3">
          <input type="checkbox" name="acceptingNew" defaultChecked={initial.acceptingNew} className="size-5 accent-[var(--color-teal)]" />
          <span>
            <span className="font-medium">Accept new bookings</span>
            <span className="block text-ui text-ink-soft">Turn off to stop all bookings and leave the list. For leave, add days off above instead.</span>
          </span>
        </label>
      </section>

      <section className="panel space-y-5 p-6 sm:p-7">
        <div>
          <h2 className="text-xl font-semibold">Clinic</h2>
          <p className="mt-1 text-ui text-ink-soft">
            {initial.city
              ? "Patients search by city, and see this address on their appointments"
              : "Add this so patients who search by city can find you"}
          </p>
        </div>
        <ClinicFields state={state} initial={initial} />
      </section>

      <section className="panel space-y-5 p-6 sm:p-7">
        <h2 className="text-xl font-semibold">Profile</h2>
        <Input label="Full name" name="name" defaultValue={initial.name} state={state} />
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Email" name="email" hint="Contact support to change your sign-in email">
            <input id="email" className="field bg-paper text-ink-soft" value={email} readOnly />
          </Field>
          <Input label="Phone" name="phone" type="tel" defaultValue={initial.phone} state={state} />
        </div>
        <div className="grid gap-5 sm:grid-cols-3">
          <Select label="Specialization" name="specialization" defaultValue={initial.specialization} state={state}>
            {SPECIALIZATIONS.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </Select>
          <Input label="Years of experience" name="experienceYears" type="number" min={0} max={70} defaultValue={initial.experienceYears} state={state} />
          <Input label="Consultation fee" name="consultationFee" type="number" min={0} defaultValue={initial.consultationFee} state={state} hint="Optional" />
        </div>
        <Field label="About you" name="bio" error={e.bio} hint="A sentence or two patients see when choosing a doctor">
          <textarea id="bio" name="bio" className="field" maxLength={800} defaultValue={initial.bio} />
        </Field>
      </section>

      <FormAlert state={state} />
      <SubmitButton pending="Saving…" busy={pending}>Save changes</SubmitButton>
    </form>
  );
}
