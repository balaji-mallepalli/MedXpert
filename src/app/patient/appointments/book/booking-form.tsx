"use client";

import { useActionState, useEffect, useMemo, useState } from "react";
import { bookAppointment } from "@/app/actions/patient";
import { FormAlert, SubmitButton, type ActionState } from "@/components/form";

type Doctor = {
  id: string;
  name: string;
  specialization: string;
  experienceYears: number;
  consultationFee: number | null;
  bio: string | null;
  workDays: number[];
  hours: string;
};
type Day = { iso: string; weekday: number; label: string };
type Slot = { iso: string; label: string };

export function BookingForm({
  doctors,
  days,
  initialSpecialization,
  initialDoctor,
}: {
  doctors: Doctor[];
  days: Day[];
  initialSpecialization: string;
  initialDoctor: string;
}) {
  const [state, action] = useActionState<ActionState, FormData>(bookAppointment, {});
  const specializations = useMemo(() => [...new Set(doctors.map((d) => d.specialization))].sort(), [doctors]);
  const [filter, setFilter] = useState(specializations.includes(initialSpecialization) ? initialSpecialization : "");
  const firstWorkingDay = (id: string) => {
    const d = doctors.find((x) => x.id === id);
    return d ? (days.find((day) => d.workDays.includes(day.weekday))?.iso ?? "") : "";
  };
  const startDoctor = doctors.some((d) => d.id === initialDoctor) ? initialDoctor : "";
  const [doctorId, setDoctorId] = useState(startDoctor);
  const [date, setDate] = useState(() => firstWorkingDay(startDoctor));
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [slotError, setSlotError] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const doctor = doctors.find((d) => d.id === doctorId);
  const workingDays = doctor ? days.filter((d) => doctor.workDays.includes(d.weekday)) : [];
  const visible = filter ? doctors.filter((d) => d.specialization === filter) : doctors;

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

  if (!doctors.length)
    return (
      <div className="panel p-8 text-center">
        <p className="font-display text-lg font-semibold">No doctors are taking bookings right now</p>
        <p className="mt-1 text-ink-soft">Check back soon.</p>
      </div>
    );

  return (
    <form action={action} className="space-y-10">
      <input type="hidden" name="doctorId" value={doctorId} />
      <input type="hidden" name="startsAt" value={startsAt} />

      <fieldset>
        <legend className="mb-3 font-display text-xl font-bold">Doctor</legend>
        <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Filter by specialty">
          {["", ...specializations].map((s) => (
            <button
              key={s || "all"}
              type="button"
              onClick={() => setFilter(s)}
              aria-pressed={filter === s}
              className={`rounded-full border px-3.5 py-1.5 text-[0.9rem] font-bold transition-colors ${
                filter === s ? "border-ink bg-ink text-white" : "border-line bg-surface text-ink-soft hover:border-ink-faint"
              }`}
            >
              {s || "All specialties"}
            </button>
          ))}
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          {visible.map((d) => (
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
                <span className="block font-bold">Dr. {d.name}</span>
                <span className="block text-[0.925rem] text-ink-soft">
                  {d.specialization}, {d.experienceYears} {d.experienceYears === 1 ? "year" : "years"} experience
                  {d.consultationFee != null ? `, fee ${d.consultationFee}` : ""}
                </span>
                <span className="mt-1 block text-[0.85rem] text-ink-faint">{d.hours}</span>
                {d.bio ? <span className="mt-2 block text-[0.9rem] text-ink-soft">{d.bio}</span> : null}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {doctor ? (
        <fieldset>
          <legend className="mb-3 font-display text-xl font-bold">Day and time</legend>
          {workingDays.length ? (
            <>
              <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-2">
                {workingDays.map((d) => (
                  <button
                    key={d.iso}
                    type="button"
                    onClick={() => chooseDay(d.iso)}
                    aria-pressed={date === d.iso}
                    className={`shrink-0 rounded-[var(--radius-control)] border px-3.5 py-2 text-[0.925rem] font-bold tnum ${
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
                        className={`rounded-[var(--radius-control)] border py-2.5 font-bold tnum ${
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
            <p className="text-ink-soft">Dr. {doctor.name} has no working days in the next two weeks.</p>
          )}
        </fieldset>
      ) : null}

      {doctor && startsAt ? (
        <fieldset className="panel max-w-2xl space-y-4 p-5 sm:p-6">
          <legend className="sr-only">Confirm</legend>
          <p className="font-display text-xl font-bold">
            Dr. {doctor.name}, {days.find((d) => d.iso === date)?.label} at{" "}
            {slots?.find((s) => s.iso === startsAt)?.label}
          </p>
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
