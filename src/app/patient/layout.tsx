import { Suspense } from "react";
import { AppShell } from "@/components/app-shell";
import { EmailNotice } from "@/components/email-notice";
import type { NavItem } from "@/components/nav-links";

const NAV: NavItem[] = [
  { href: "/patient", label: "Overview", icon: "Home", exact: true },
  { href: "/patient/appointments", label: "Appointments", icon: "Calendar" },
  { href: "/patient/prescriptions", label: "Prescriptions", icon: "Pill" },
  { href: "/patient/records", label: "Records", icon: "Folder" },
  { href: "/patient/symptoms", label: "Symptom checker", icon: "Clipboard" },
  { href: "/patient/assistant", label: "Health assistant", icon: "Chat" },
  { href: "/patient/profile", label: "Profile", icon: "User" },
];

export default function PatientLayout({ children }: LayoutProps<"/patient">) {
  return (
    <AppShell nav={NAV} home="/patient">
      <Suspense fallback={null}>
        <EmailNotice />
      </Suspense>
      {children}
    </AppShell>
  );
}
