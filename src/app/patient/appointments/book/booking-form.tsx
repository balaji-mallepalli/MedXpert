"use client";

import { useActionState, useEffect, useState } from "react";
import { bookAppointment } from "@/app/actions/patient";
import { FormAlert, SubmitButton, type ActionState } from "@/components/form";
import { rupees } from "@/lib/constants";

type Doctor = {
  id: string;
  name: string;
  specialization: string;
  experienceYears: number;
  consultationFee: number | null;
  bio: string | null;
  clinic: string;
  /** Dates in the next two weeks they work, without their days off. */
  openDays: string[];
  hours: string;
};
type Day = { iso: string; label: string };
type Slot = { iso: string; label: string };

export function BookingForm({
  doctors,
  days,
  heading,
  initialDoctor,
}: {
  doctors: Doctor[];
  days: Day[];
  heading: string;
  initialDoctor: string;
}) {
  const [state, action] = useActionState<ActionState, FormData>(bookAppointment, {});
  const firstWorkingDay = (id: string) => doctors.find((d) => d.id === id)?.openDays[0] ?? "";
  const startDoctor = doctors.some((d) => d.id === initialDoctor) ? initialDoctor : "";
  const [doctorId, setDoctorId] = useState(startDoctor);
  const [date, setDate] = useState(() => firstWorkingDay(startDoctor));
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [slotError, setSlotError] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const doctor = doctors.find((d) => d.id === doctorId);
  const workingDays = doctor ? days.filter((d) => doctor.openDays.includes(d.iso)) : [];

  function chooseDay(iso: string) {
    setDate(iso);
    setSlots(null);
    setSlotError("");
    setStartsAt("");
  }

  function chooseDoctor(id: string) {
    setDoctorId(id);
    chooseDay(firstWorkingDay(id));
  }

  // Load open times whenever the doctor or day changes; state is reset by the handlers above.
  useEffect(() => {
    if (!doctorId || !date) return;
    let cancelled = false;
    fetch(`/api/slots?doctorId=${encodeURIComponent(doctorId)}&date=${date}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error())))
      .then((data: { slots: Slot[] }) => !cancelled && setSlots(data.slots))
      .catch(() => !cancelled && setSlotError("Couldn't load times. Try another day or reload the page."));
    return () => {
      cancelled = true;
    };
  }, [doctorId, date]);

  return (
    <form action={action} className="space-y-10">
      <input type="hidden" name="doctorId" value={doctorId} />
      <input type="hidden" name="startsAt" value={startsAt} />

      <fieldset>
        <legend className="mb-3 font-display text-xl font-semibold">{heading}</legend>
        <div className="grid gap-3 md:grid-cols-2">
          {doctors.map((d) => (
            <label
              key={d.id}
              className={`panel flex cursor-pointer gap-3 p-4 transition-colors ${
                d.id === doctorId ? "border-teal bg-teal-wash/40 ring-1 ring-teal" : "hover:border-ink-faint"
              }`}
            >
              <input
                type="radio"
                name="doctorChoice"
                value={d.id}
                checked={d.id === doctorId}
                onChange={() => chooseDoctor(d.id)}
                className="mt-1.5 size-4 accent-[var(--color-teal)]"
              />
              <span className="min-w-0">
                <span className="block font-medium">Dr. {d.name}</span>
                <span className="block text-ui text-ink-soft">
                  {d.specialization}, {d.experienceYears} {d.experienceYears === 1 ? "year" : "years"} experience
                  {d.consultationFee != null ? (
                    <>
                      , <span className="whitespace-nowrap">fee {rupees(d.consultationFee)}</span>
                    </>
                  ) : null}
                </span>
                {d.clinic ? <span className="mt-1 block text-ui">{d.clinic}</span> : null}
                <span className="mt-1 block text-meta text-ink-faint">{d.hours}</span>
                {d.bio ? <span className="mt-2 block text-ui text-ink-soft">{d.bio}</span> : null}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {doctor ? (
        <fieldset>
          <legend className="mb-3 font-display text-xl font-semibold">Day and time</legend>
          {workingDays.length ? (
            <>
              <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-2">
                {workingDays.map((d) => (
                  <button
                    key={d.iso}
                    type="button"
                    onClick={() => chooseDay(d.iso)}
                    aria-pressed={date === d.iso}
                    className={`shrink-0 rounded-[var(--radius-control)] border px-3.5 py-2 text-ui font-medium tnum ${
                      date === d.iso ? "border-ink bg-ink text-white" : "border-line bg-surface hover:border-ink-faint"
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
              <div className="mt-4 min-h-24" aria-live="polite">
                {slotError ? (
                  <p className="text-alert">{slotError}</p>
                ) : slots === null ? (
                  <p className="text-ink-soft">Loading open times…</p>
                ) : slots.length === 0 ? (
                  <p className="text-ink-soft">No open times left on this day. Try another day.</p>
                ) : (
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-7">
                    {slots.map((s) => (
                      <button
                        key={s.iso}
                        type="button"
                        onClick={() => setStartsAt(s.iso)}
                        aria-pressed={startsAt === s.iso}
                        className={`rounded-[var(--radius-control)] border py-2.5 font-medium tnum ${
                          startsAt === s.iso
                            ? "border-teal bg-teal text-white"
                            : "border-line bg-surface hover:border-teal hover:text-teal-deep"
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : (
            <p className="text-ink-soft">Dr. {doctor.name} is away for the next two weeks. Try another doctor, or check back later.</p>
          )}
        </fieldset>
      ) : null}

      {doctor && startsAt ? (
        <fieldset className="panel max-w-2xl space-y-4 p-5 sm:p-6">
          <legend className="sr-only">Confirm</legend>
          <p className="font-display text-xl font-semibold">
            Dr. {doctor.name}, {days.find((d) => d.iso === date)?.label} at{" "}
            {slots?.find((s) => s.iso === startsAt)?.label}
          </p>
          {doctor.clinic ? <p className="text-ink-soft">{doctor.clinic}</p> : null}
          <div>
            <label htmlFor="reason" className="label">
              Reason for visit <span className="font-normal text-ink-soft">(optional)</span>
            </label>
            <textarea
              id="reason"
              name="reason"
              maxLength={500}
              className="field"
              placeholder="For example: cough for a week, follow-up on blood test"
            />
          </div>
          <FormAlert state={state} />
          <SubmitButton pending="Booking…">Book appointment</SubmitButton>
        </fieldset>
      ) : null}
    </form>
  );
}
