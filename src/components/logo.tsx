import Link from "next/link";

export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="var(--color-teal)" />
      <path
        d="M5 17h4.2l2.6-6.5 4.6 12 3.4-14.5 2.8 9H27"
        fill="none"
        stroke="white"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2.5 rounded-md">
      <LogoMark />
      <span className="font-display text-xl font-semibold tracking-tight">MedXpert</span>
    </Link>
  );
}
