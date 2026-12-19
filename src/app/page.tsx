import Link from "next/link";
import { Logo } from "@/components/logo";
import { AppointmentSlip, MedicineRow } from "@/components/medical";
import { Calendar, Chat, Folder, Pill } from "@/components/icons";

// Fixed example data for the hero illustration (static, so the page prerenders).
const EXAMPLE_START = new Date("2026-03-12T05:00:00Z");
const EXAMPLE_END = new Date("2026-03-12T05:30:00Z");
const EXAMPLE_MEDS = [
  { medication: "Amoxicillin", strength: "500 mg", morning: 1, afternoon: 1, night: 1, timing: "AFTER_FOOD" as const, durationDays: 5, instructions: null },
  { medication: "Cetirizine", strength: "10 mg", morning: 0, afternoon: 0, night: 1, timing: "ANY" as const, durationDays: 7, instructions: null },
];

const PATIENT_FEATURES = [
  {
    icon: Calendar,
    title: "Book a doctor",
    text: "See each doctor's open times and pick one. Cancel from the same screen if plans change.",
  },
  {
    icon: Pill,
    title: "Know what to take, and when",
    text: "Prescriptions show every medicine as a morning, afternoon and night schedule, with food instructions.",
  },
  {
    icon: Folder,
    title: "Keep your reports together",
    text: "Upload lab results and scans once. Doctors you book with can see them before your visit.",
  },
  {
    icon: Chat,
    title: "Check symptoms, ask questions",
    text: "Describe how you feel and get guidance on what to do next, including which doctor to see.",
  },
];

export default function Home() {
  return (
    <div className="min-h-dvh">
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-5 sm:px-8">
        <Logo />
        <nav className="flex items-center gap-2 sm:gap-3">
          <Link href="/login" className="btn btn-outline btn-sm">
            Sign in
          </Link>
          <Link href="/register/patient" className="btn btn-primary btn-sm hidden sm:inline-flex">
            Create account
          </Link>
        </nav>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 pt-10 pb-20 sm:px-8 lg:pt-16 xl:grid-cols-[1.05fr_1fr]">
          <div>
            <h1 className="text-[2.1rem] leading-[1.08] font-semibold sm:text-5xl lg:text-6xl">
              Your doctor visits, medicines and reports, kept together.
            </h1>
            <p className="mt-6 max-w-xl text-lg text-ink-soft">
              Book a doctor at a time that suits you, see exactly when to take each medicine, and keep every report
              in one place. When something feels off, the symptom checker helps you decide what to do next.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/register/patient" className="btn btn-primary">
                Create a patient account
              </Link>
              <Link href="/login" className="btn btn-outline">
                Sign in
              </Link>
            </div>
            <p className="mt-6 text-ink-soft">
              Are you a doctor?{" "}
              <Link href="/register/doctor" className="link">
                Join MedXpert
              </Link>
            </p>
          </div>

          <figure className="relative w-full max-w-xl">
            <div className="space-y-4 xl:pl-6">
              <AppointmentSlip
                startsAt={EXAMPLE_START}
                endsAt={EXAMPLE_END}
                title="Dr. Ananya Rao"
                subtitle="General Medicine"
                reason="Follow-up on cough and fever"
              />
              <div className="panel ml-auto max-w-md px-5 py-2 sm:mr-[-1rem]">
                <p className="pt-2 font-display font-semibold">Today&apos;s medicines</p>
                <div className="rows">
                  {EXAMPLE_MEDS.map((m) => (
                    <MedicineRow key={m.medication} item={m} />
                  ))}
                </div>
              </div>
            </div>
            <figcaption className="sr-only">An example of the patient dashboard: the next appointment and today&apos;s medicines.</figcaption>
          </figure>
        </section>

        <section className="border-t border-line bg-surface">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8">
            <h2 className="max-w-xl text-3xl font-semibold">Everything from your visits, in one account</h2>
            <ul className="mt-10 grid gap-x-12 gap-y-9 sm:grid-cols-2">
              {PATIENT_FEATURES.map(({ icon: Icon, title, text }) => (
                <li key={title} className="flex gap-4">
                  <span className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-full bg-teal-wash text-teal-deep">
                    <Icon size={20} />
                  </span>
                  <div>
                    <h3 className="text-lg font-semibold">{title}</h3>
                    <p className="mt-1 text-ink-soft">{text}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-16 sm:px-8">
          <div className="grid gap-8 rounded-[var(--radius-slip)] bg-ink px-7 py-10 text-white sm:px-10 md:grid-cols-[1.4fr_1fr] md:items-center">
            <div>
              <h2 className="text-3xl font-semibold">For doctors</h2>
              <p className="mt-3 max-w-xl text-white/80">
                Set your hours once and patients book into them. Before each visit you can read the patient&apos;s
                reports and past prescriptions, and after it write a prescription they can actually follow.
              </p>
            </div>
            <div className="md:justify-self-end">
              <Link href="/register/doctor" className="btn bg-white text-ink hover:bg-teal-wash">
                Join as a doctor
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto max-w-6xl px-5 py-8 text-ui text-ink-soft sm:px-8">
          <p className="max-w-3xl">
            MedXpert&apos;s symptom checker and assistant give general health information, not a diagnosis. In an
            emergency, call your local emergency number or go to the nearest emergency department.
          </p>
          <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1">
            <span>© {2026} MedXpert</span>
            <Link href="/privacy" className="hover:text-ink">
              Privacy policy
            </Link>
            <Link href="/terms" className="hover:text-ink">
              Terms of use
            </Link>
          </p>
        </div>
      </footer>
    </div>
  );
}
