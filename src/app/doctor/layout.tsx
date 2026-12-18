import { AppShell } from "@/components/app-shell";
import type { NavItem } from "@/components/nav-links";

const NAV: NavItem[] = [
  { href: "/doctor", label: "Today", icon: "Home", exact: true },
  { href: "/doctor/appointments", label: "Appointments", icon: "Calendar" },
  { href: "/doctor/patients", label: "Patients", icon: "Users" },
  { href: "/doctor/profile", label: "Hours and profile", icon: "Settings" },
];

export default function DoctorLayout({ children }: LayoutProps<"/doctor">) {
  return (
    <AppShell nav={NAV} home="/doctor">
      {children}
    </AppShell>
  );
}
