import type { Metadata } from "next";
import { PageHeader } from "@/components/medical";
import { Alert } from "@/components/icons";
import { SymptomChecker } from "./symptom-checker";

export const metadata: Metadata = { title: "Symptom checker" };

export default function SymptomsPage() {
  return (
    <>
      <PageHeader
        title="Symptom checker"
        description="Tell us what's going on and we'll suggest what to do next, including which kind of doctor to see."
      />
      <p className="mb-8 flex max-w-3xl gap-3 rounded-[var(--radius-control)] border border-alert/30 bg-alert-wash px-4 py-3 text-[0.95rem]">
        <Alert className="mt-0.5 shrink-0 text-alert" />
        <span>
          <strong>Having chest pain, trouble breathing, or signs of a stroke?</strong> Don&apos;t use this. Call your
          local emergency number now.
        </span>
      </p>
      <SymptomChecker />
    </>
  );
}
