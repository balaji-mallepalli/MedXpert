import { Suspense } from "react";
import { AppShell } from "@/components/app-shell";
import { EmailNotice } from "@/components/email-notice";
import type { NavItem } from "@/components/nav-links";
import { VerificationNotice } from "@/components/verification-notice";

const NAV: NavItem[] = [
  { href: "/doctor", label: "Today", icon: "Home", exact: true },
  { href: "/doctor/appointments", label: "Appointments", icon: "Calendar" },
  { href: "/doctor/patients", label: "Patients", icon: "Users" },
  { href: "/doctor/profile", label: "Hours and profile", icon: "Settings" },
];

export default function DoctorLayout({ children }: LayoutProps<"/doctor">) {
  return (
    <AppShell nav={NAV} home="/doctor">
      <Suspense fallback={null}>
        <EmailNotice />
      </Suspense>
      <Suspense fallback={null}>
        <VerificationNotice />
      </Suspense>
      {children}
    </AppShell>
  );
}
