"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, type Ref } from "react";
import * as Icons from "./icons";

export type NavItem = { href: string; label: string; icon: keyof typeof Icons; exact?: boolean };

export function NavLinks({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  const nav = useRef<HTMLElement>(null);
  // On a phone the menu scrolls sideways, so bring the current page's tab into view.
  useEffect(() => {
    const tab = nav.current?.querySelector<HTMLElement>("[aria-current=page]");
    if (nav.current && tab) nav.current.scrollLeft = tab.offsetLeft - (nav.current.clientWidth - tab.offsetWidth) / 2;
  }, [pathname]);
  return <NavList items={items} pathname={pathname} ref={nav} />;
}

/** Hook-free so it can also be the Suspense fallback (no active highlight). */
export function NavList({ items, pathname, ref }: { items: NavItem[]; pathname: string; ref?: Ref<HTMLElement> }) {
  return (
    <nav ref={ref} aria-label="Main" className="relative overflow-x-auto px-3 pb-3 [scrollbar-width:none] lg:overflow-visible lg:px-4 lg:pb-0">
      <ul className="flex w-max gap-1 lg:w-auto lg:flex-col">
        {items.map((item) => {
          const Icon = Icons[item.icon];
          const active = item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-3 rounded-[var(--radius-control)] px-3 py-2.5 whitespace-nowrap transition-colors ${
                  active ? "bg-teal-wash font-medium text-teal-deep" : "text-ink-soft hover:bg-paper hover:text-ink"
                }`}
              >
                <Icon size={19} />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
