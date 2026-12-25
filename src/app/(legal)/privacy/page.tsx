import type { Metadata } from "next";
import Link from "next/link";
import { CONSENT_VERSION } from "@/lib/constants";
import { OPERATOR } from "@/lib/operator";

export const metadata: Metadata = { title: "Privacy policy" };

export default function PrivacyPage() {
  const who = OPERATOR.entity || "the operator of this MedXpert service";
  const email = OPERATOR.email || "the contact email listed here";
  return (
    <>
      <h1>Privacy policy</h1>
      <p className="lead">Version {CONSENT_VERSION}. This explains what MedXpert keeps about you, who can see it, and how to get it back or deleted.</p>

      <h2>Who is responsible for your data</h2>
      <p>
        MedXpert is run by {who}, which is the data fiduciary for your personal data under India&apos;s Digital Personal Data
        Protection Act, 2023. For any privacy question or complaint, contact our grievance officer
        {OPERATOR.grievanceOfficer ? `, ${OPERATOR.grievanceOfficer},` : ""} at {email}.
      </p>

      <h2>What we keep</h2>
      <ul>
        <li>Your account: name, email, phone number, and your password stored in a form that can&apos;t be read back.</li>
        <li>
          If you&apos;re a patient: date of birth, gender, blood group, allergies and long-term conditions; your appointments,
          prescriptions, the reports you or your doctors upload, your symptom checks and your conversations with the health
          assistant.
        </li>
        <li>If you&apos;re a doctor: your specialization, experience, working hours, clinic address and medical registration details.
          Patients can see all of these except the registration details.</li>
        <li>For security: when you sign in, failed sign-in attempts and the network address they came from.</li>
        <li>
          Visit counts: which page was opened, the approximate location, the type of device and browser, and the site that
          linked here. Searches, codes and patient IDs are removed first, and we don&apos;t link visits to your account.
        </li>
      </ul>

      <h2>Why we use it</h2>
      <ul>
        <li>To let you book doctors, and to show your doctors what they need to treat you.</li>
        <li>To show you your prescriptions, reports and appointment history.</li>
        <li>To run the symptom checker and health assistant when you choose to use them.</li>
        <li>To check that doctors are genuinely registered before patients can book them.</li>
        <li>To keep accounts secure, for example by blocking repeated wrong passwords.</li>
        <li>To see which pages are used, so we can improve them.</li>
      </ul>
      <p>We don&apos;t sell your data or use it for advertising.</p>

      <h2>Who can see it</h2>
      <ul>
        <li>
          <strong>Doctors you book</strong> can see your profile, reports, prescriptions and visit history from the time you
          book them. Every time a doctor opens your chart or a report, it&apos;s recorded, and you can see that list under
          Records.
        </li>
        <li>
          <strong>MedXpert admins</strong> review doctors&apos; registration details. They can&apos;t see patients&apos; health
          information.
        </li>
        <li>
          <strong>Service providers</strong> who run parts of MedXpert for us, only to provide it: Vercel (hosting, file
          storage and visit counts), Neon (database) and Google (sending emails about your account and appointments, and the AI behind the symptom
          checker and assistant). When you use those AI features, what you type, along with your age, gender, conditions and allergies, is sent to Google to produce the
          answer. These providers may process data outside India.
        </li>
        <li>Authorities, only where the law requires it.</li>
      </ul>

      <h2>Your rights</h2>
      <ul>
        <li>
          <strong>Get a copy</strong> of your data: Profile, then Download my data.
        </li>
        <li>
          <strong>Correct</strong> your details: on your Profile page, or ask us.
        </li>
        <li>
          <strong>Delete your account</strong> and withdraw consent: Profile, then Delete my account. If you&apos;re a
          patient, this removes your account, health information and uploaded files. If you&apos;re a doctor, it removes your
          contact, clinic and sign-in details, but not your patients&apos; records (see below).
        </li>
        <li>
          <strong>Nominate</strong> someone to exercise these rights if you die or can&apos;t act: email us.
        </li>
        <li>
          <strong>Complain</strong>: contact our grievance officer first. If you&apos;re not satisfied, you can complain to the
          Data Protection Board of India.
        </li>
      </ul>

      <h2>How long we keep it</h2>
      <p>
        We keep your data while your account is open. When you delete your account we remove it, except anything we&apos;re
        legally required to keep, which we hold only for as long as that law requires.
      </p>
      <p>
        Visits, prescriptions and reports belong to the patient&apos;s record. When a doctor deletes their account, these stay
        with the patient, along with the doctor&apos;s name, specialization and registration details, so the patient can still
        show who treated them. They&apos;re removed when the patient deletes their own account.
      </p>

      <h2>Age</h2>
      <p>You must be 18 or older to create an account.</p>

      <h2>Security</h2>
      <p>
        Data is encrypted in transit, files are stored privately and only served to people allowed to see them, and access to
        patient records is logged. No system is perfectly secure; if a breach affects you, we&apos;ll tell you and the Data
        Protection Board as the law requires.
      </p>

      <h2>Changes</h2>
      <p>
        If we change this policy in a way that affects you, we&apos;ll ask you to agree again. See also our{" "}
        <Link href="/terms">terms of use</Link>.
      </p>
    </>
  );
}
