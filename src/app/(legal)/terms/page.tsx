import type { Metadata } from "next";
import Link from "next/link";
import { CONSENT_VERSION } from "@/lib/constants";
import { OPERATOR } from "@/lib/operator";

export const metadata: Metadata = { title: "Terms of use" };

export default function TermsPage() {
  const who = OPERATOR.entity || "the operator of this MedXpert service";
  return (
    <>
      <h1>Terms of use</h1>
      <p className="lead">Version {CONSENT_VERSION}. By creating an account you agree to these terms.</p>

      <h2>What MedXpert is</h2>
      <p>
        MedXpert, run by {who}, lets patients find and book independent doctors and keep their prescriptions and reports in
        one place. MedXpert is not a hospital or clinic and does not provide medical care. Each doctor is responsible for
        the advice and treatment they give.
      </p>

      <h2>Not for emergencies</h2>
      <p>
        If you or someone else may be in danger, call 112 or go to the nearest emergency department. Don&apos;t wait for an
        appointment or an answer in MedXpert.
      </p>

      <h2>The symptom checker and health assistant</h2>
      <p>
        They give general health information produced by AI. They can be wrong, they don&apos;t know your full history, and
        they are not a diagnosis or a prescription. Always follow your doctor&apos;s advice over theirs.
      </p>

      <h2>Your account</h2>
      <ul>
        <li>You must be 18 or older and give accurate details.</li>
        <li>Keep your password private. You&apos;re responsible for what happens under your account.</li>
        <li>Only upload reports that belong to you, and nothing unlawful.</li>
      </ul>

      <h2>Doctors</h2>
      <ul>
        <li>You must hold a valid registration with the National Medical Commission or a state medical council, and keep it current.</li>
        <li>
          You must follow the rules that apply to your practice, including the National Medical Commission&apos;s regulations and,
          for remote consultations, the Telemedicine Practice Guidelines.
        </li>
        <li>
          We check registrations before you appear to patients, and we may suspend you if a registration can&apos;t be
          verified or these terms are broken. Our check doesn&apos;t make us responsible for your clinical decisions.
        </li>
        <li>Use patients&apos; information only to care for them.</li>
      </ul>

      <h2>Bookings and fees</h2>
      <p>
        MedXpert doesn&apos;t take payments today. Any consultation fee shown is set by the doctor and paid to them directly.
        Cancel through MedXpert if you can&apos;t make an appointment, so the time is freed for someone else.
      </p>

      <h2>Suspension and closing your account</h2>
      <p>
        You can delete your account at any time from your profile. We may suspend accounts that misuse MedXpert or put
        others at risk.
      </p>

      <h2>Liability</h2>
      <p>
        We work to keep MedXpert available and accurate, but we provide it as it is. To the extent the law allows, we
        aren&apos;t liable for medical outcomes, for doctors&apos; advice, or for losses caused by outages.
      </p>

      <h2>Law</h2>
      <p>These terms are governed by the laws of India.</p>

      <p>
        How we handle your data is in our <Link href="/privacy">privacy policy</Link>.
        {OPERATOR.email ? ` Questions: ${OPERATOR.email}.` : ""}
      </p>
    </>
  );
}
