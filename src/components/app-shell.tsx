import { Suspense, type ReactNode } from "react";
import { getCurrentUser } from "@/lib/auth";
import { Logo } from "./logo";
import { NavLinks, NavList, type NavItem } from "./nav-links";
import { LogOut } from "./icons";

async function UserCard() {
  const user = await getCurrentUser();
  if (!user) return null;
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <p className="truncate font-bold">{user.role === "DOCTOR" ? `Dr. ${user.name}` : user.name}</p>
        <p className="truncate text-[0.85rem] text-ink-soft">{user.email}</p>
      </div>
      <form method="post" action="/api/logout">
        <button type="submit" className="btn btn-outline btn-sm" aria-label="Sign out" title="Sign out">
          <LogOut size={18} />
        </button>
      </form>
    </div>
  );
}

export function AppShell({ nav, home, children }: { nav: NavItem[]; home: string; children: ReactNode }) {
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[17rem_1fr]">
      <aside className="border-b border-line bg-surface lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:border-r lg:border-b-0">
        <div className="flex items-center justify-between px-5 pt-4 pb-3 lg:px-6 lg:pt-6 lg:pb-6">
          <Logo href={home} />
        </div>
        <Suspense fallback={<NavList items={nav} pathname="" />}>
          <NavLinks items={nav} />
        </Suspense>
        <div className="hidden border-t border-line-soft px-6 py-5 lg:mt-auto lg:block">
          <Suspense fallback={<div className="h-11" />}>
            <UserCard />
          </Suspense>
        </div>
      </aside>
      <main className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8 lg:py-10">
        {children}
        <div className="mt-12 border-t border-line pt-5 lg:hidden">
          <Suspense fallback={null}>
            <UserCard />
          </Suspense>
        </div>
      </main>
    </div>
  );
}
