"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { analyzeSymptoms, type SymptomResponse } from "@/app/actions/symptoms";
import { Alert, Check, Search, X } from "@/components/icons";
import { AI_DISCLAIMER } from "@/lib/constants";
import { COMMON_CONDITIONS, DURATIONS, SYMPTOM_GROUPS, URGENCY_COPY } from "@/lib/symptoms";

const STEPS = ["Symptoms", "Details", "What to do"] as const;
const GROUPS = Object.keys(SYMPTOM_GROUPS) as (keyof typeof SYMPTOM_GROUPS)[];

const URGENCY_STYLE = {
  emergency: "border-alert bg-alert-wash text-alert",
  urgent: "border-amber/50 bg-amber-wash text-amber",
  routine: "border-teal/40 bg-teal-wash text-teal-deep",
  self_care: "border-line bg-surface text-ink",
} as const;

export function SymptomChecker() {
  const [step, setStep] = useState(0);
  const [selected, setSelected] = useState<string[]>([]);
  const [group, setGroup] = useState<(typeof GROUPS)[number]>(GROUPS[0]);
  const [query, setQuery] = useState("");
  const [details, setDetails] = useState("");
  const [duration, setDuration] = useState<keyof typeof DURATIONS>("days");
  const [severity, setSeverity] = useState(4);
  const [conditions, setConditions] = useState<string[]>([]);
  const [response, setResponse] = useState<SymptomResponse | null>(null);
  const [pending, startTransition] = useTransition();
  const [stepError, setStepError] = useState("");

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    return Object.values(SYMPTOM_GROUPS)
      .flat()
      .filter(([name, desc]) => name.toLowerCase().includes(q) || desc.toLowerCase().includes(q));
  }, [query]);

  const toggle = (name: string) =>
    setSelected((s) => (s.includes(name) ? s.filter((x) => x !== name) : [...s, name]));

  function next() {
    if (step === 0 && !selected.length && details.trim().length < 3) {
      setStepError("Choose at least one symptom, or describe how you feel.");
      return;
    }
    setStepError("");
    if (step === 1) {
      setStep(2);
      setResponse(null);
      startTransition(async () => {
        setResponse(await analyzeSymptoms({ symptoms: selected, details, duration, severity, conditions }));
      });
      return;
    }
    setStep((s) => s + 1);
  }

  function restart() {
    setStep(0);
    setSelected([]);
    setDetails("");
    setDuration("days");
    setSeverity(4);
    setConditions([]);
    setResponse(null);
  }

  return (
    <div className="max-w-4xl">
      <ol className="mb-8 flex gap-2 sm:gap-6" aria-label="Progress">
        {STEPS.map((label, i) => (
          <li key={label} className="flex items-center gap-2" aria-current={i === step ? "step" : undefined}>
            <span
              className={`flex size-8 items-center justify-center rounded-full text-[0.9rem] font-bold tnum ${
                i < step ? "bg-teal text-white" : i === step ? "bg-ink text-white" : "border border-line bg-surface text-ink-faint"
              }`}
            >
              {i < step ? <Check size={16} /> : i + 1}
            </span>
            <span className={`hidden sm:inline ${i === step ? "font-bold" : "text-ink-soft"}`}>{label}</span>
          </li>
        ))}
      </ol>

      {step === 0 && (
        <section className="space-y-6">
          <div className="relative">
            <label htmlFor="symptom-search" className="label">
              Search symptoms
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-faint" size={18} />
              <input
                id="symptom-search"
                className="field pl-10"
                placeholder="For example: headache, cough, rash"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                autoComplete="off"
              />
            </div>
            {matches.length > 0 && (
              <ul className="panel absolute z-10 mt-1 max-h-72 w-full overflow-auto py-1 shadow-lg">
                {matches.map(([name, desc]) => (
                  <li key={name}>
                    <button
                      type="button"
                      className="w-full px-4 py-2 text-left hover:bg-paper"
                      onClick={() => {
                        if (!selected.includes(name)) toggle(name);
                        setQuery("");
                      }}
                    >
                      <span className="font-bold">{name}</span>
                      <span className="block text-[0.85rem] text-ink-soft">{desc}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {selected.length > 0 && (
            <div>
              <p className="label">Selected</p>
              <ul className="flex flex-wrap gap-2">
                {selected.map((s) => (
                  <li key={s}>
                    <button
                      type="button"
                      onClick={() => toggle(s)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-ink py-1.5 pr-2.5 pl-3.5 text-[0.9rem] font-bold text-white"
                      aria-label={`Remove ${s}`}
                    >
                      {s} <X size={15} />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div>
            <div className="mb-3 flex flex-wrap gap-1 border-b border-line" role="tablist" aria-label="Body area">
              {GROUPS.map((g) => (
                <button
                  key={g}
                  type="button"
                  role="tab"
                  aria-selected={g === group}
                  onClick={() => setGroup(g)}
                  className={`-mb-px border-b-2 px-3 py-2 text-[0.95rem] ${
                    g === group ? "border-teal font-bold text-teal-deep" : "border-transparent text-ink-soft hover:text-ink"
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3" role="tabpanel">
              {SYMPTOM_GROUPS[group].map(([name, desc]) => {
                const on = selected.includes(name);
                return (
                  <button
                    key={name}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggle(name)}
                    className={`rounded-[var(--radius-control)] border px-3.5 py-2.5 text-left transition-colors ${
                      on ? "border-teal bg-teal-wash" : "border-line bg-surface hover:border-ink-faint"
                    }`}
                  >
                    <span className="flex items-center justify-between gap-2 font-bold">
                      {name}
                      {on ? <Check size={16} className="text-teal-deep" /> : null}
                    </span>
                    <span className="block text-[0.85rem] text-ink-soft">{desc}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label htmlFor="details" className="label">
              Anything else? <span className="font-normal text-ink-soft">(optional)</span>
            </label>
            <textarea
              id="details"
              className="field"
              maxLength={1000}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="In your own words: when it started, what makes it better or worse."
            />
          </div>
        </section>
      )}

      {step === 1 && (
        <section className="panel max-w-2xl space-y-7 p-6 sm:p-7">
          <fieldset>
            <legend className="label">How long has this been going on?</legend>
            <div className="mt-1 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {Object.entries(DURATIONS).map(([value, label]) => (
                <label
                  key={value}
                  className={`cursor-pointer rounded-[var(--radius-control)] border px-3 py-2.5 text-center text-[0.95rem] ${
                    duration === value ? "border-teal bg-teal-wash font-bold text-teal-deep" : "border-line hover:border-ink-faint"
                  }`}
                >
                  <input
                    type="radio"
                    name="duration"
                    value={value}
                    checked={duration === value}
                    onChange={() => setDuration(value as keyof typeof DURATIONS)}
                    className="sr-only"
                  />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>

          <div>
            <label htmlFor="severity" className="label">
              How bad is it, from 1 (barely noticeable) to 10 (worst imaginable)?
            </label>
            <div className="flex items-center gap-4">
              <input
                id="severity"
                type="range"
                min={1}
                max={10}
                value={severity}
                onChange={(e) => setSeverity(Number(e.target.value))}
                className="flex-1 accent-[var(--color-teal)]"
              />
              <output htmlFor="severity" className="w-10 text-center font-display text-3xl font-bold tnum">
                {severity}
              </output>
            </div>
          </div>

          <fieldset>
            <legend className="label">Do any of these apply to you?</legend>
            <div className="mt-1 flex flex-wrap gap-2">
              {COMMON_CONDITIONS.map((c) => {
                const on = conditions.includes(c);
                return (
                  <label
                    key={c}
                    className={`flex cursor-pointer items-center gap-2 rounded-full border px-3.5 py-1.5 text-[0.95rem] ${
                      on ? "border-teal bg-teal-wash font-bold text-teal-deep" : "border-line hover:border-ink-faint"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={on}
                      onChange={() => setConditions((s) => (on ? s.filter((x) => x !== c) : [...s, c]))}
                      className="accent-[var(--color-teal)]"
                    />
                    {c}
                  </label>
                );
              })}
            </div>
          </fieldset>
        </section>
      )}

      {step === 2 && (
        <section aria-live="polite">
          {pending || !response ? (
            <div className="panel flex items-center gap-4 p-6">
              <span className="size-6 animate-spin rounded-full border-[3px] border-teal-wash border-t-teal" />
              <p>Looking at your symptoms…</p>
            </div>
          ) : !response.ok ? (
            <p role="alert" className="rounded-[var(--radius-control)] bg-alert-wash px-4 py-3 text-alert">
              {response.error}
            </p>
          ) : (
            <Result response={response} />
          )}
        </section>
      )}

      {stepError ? (
        <p role="alert" className="error-text mt-5 text-[0.95rem]">
          {stepError}
        </p>
      ) : null}

      <div className="mt-8 flex flex-wrap gap-3">
        {step > 0 && step < 2 && (
          <button type="button" className="btn btn-outline" onClick={() => setStep((s) => s - 1)}>
            Back
          </button>
        )}
        {step < 2 && (
          <button type="button" className="btn btn-primary" onClick={next}>
            {step === 1 ? "See what to do" : "Continue"}
          </button>
        )}
        {step === 2 && !pending && (
          <button type="button" className="btn btn-outline" onClick={restart}>
            Start again
          </button>
        )}
      </div>
    </div>
  );
}

function Result({ response }: { response: Extract<SymptomResponse, { ok: true }> }) {
  const { result } = response;
  const copy = URGENCY_COPY[result.urgency];
  return (
    <div className="space-y-6">
      <div className={`rounded-[var(--radius-slip)] border-2 p-6 ${URGENCY_STYLE[result.urgency]}`}>
        <div className="flex items-start gap-3">
          {result.urgency === "emergency" || result.urgency === "urgent" ? <Alert className="mt-1 shrink-0" size={24} /> : null}
          <div>
            <h2 className="text-2xl font-bold">{copy.title}</h2>
            <p className="mt-1 font-bold">{copy.action}</p>
          </div>
        </div>
        <p className="mt-4 text-ink">{result.summary}</p>
        {result.urgency !== "emergency" ? (
          <Link
            href={`/patient/appointments/book?specialization=${encodeURIComponent(result.specialization)}`}
            className="btn btn-primary mt-5"
          >
            Book {/^[AEIOU]/.test(result.specialization) ? "an" : "a"} {result.specialization} doctor
          </Link>
        ) : null}
      </div>

      {result.possibleCauses.length > 0 && (
        <div className="panel p-6">
          <h3 className="text-lg font-bold">What it might be</h3>
          <ul className="mt-3 space-y-3">
            {result.possibleCauses.map((c) => (
              <li key={c.name}>
                <p>
                  <span className="font-bold">{c.name}</span>{" "}
                  <span className="text-[0.85rem] text-ink-soft">({c.likelihood})</span>
                </p>
                <p className="text-[0.95rem] text-ink-soft">{c.explanation}</p>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid gap-5 md:grid-cols-2">
        {result.selfCare.length > 0 && (
          <div className="panel p-6">
            <h3 className="text-lg font-bold">What you can do now</h3>
            <ul className="mt-3 list-disc space-y-1.5 pl-5">
              {result.selfCare.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </div>
        )}
        {result.seekCareIf.length > 0 && (
          <div className="panel p-6">
            <h3 className="text-lg font-bold">Get help sooner if</h3>
            <ul className="mt-3 list-disc space-y-1.5 pl-5">
              {result.seekCareIf.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <p className="text-[0.9rem] text-ink-soft">
        {AI_DISCLAIMER}
        {response.source === "rules" ? " This guidance came from basic rules because the AI service wasn't available." : ""}
      </p>
    </div>
  );
}
