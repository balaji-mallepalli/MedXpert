import { AppShell } from "@/components/app-shell";
import type { NavItem } from "@/components/nav-links";

const NAV: NavItem[] = [{ href: "/admin", label: "Doctor reviews", icon: "Users" }];

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <AppShell nav={NAV} home="/admin">
      {children}
    </AppShell>
  );
}
