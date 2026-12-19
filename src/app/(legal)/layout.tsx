import { Logo } from "@/components/logo";
import { OPERATOR, operatorConfigured } from "@/lib/operator";

export default function LegalLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto w-full max-w-6xl px-5 py-5 sm:px-8">
        <Logo />
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 px-5 pt-6 pb-20 sm:px-8">
        {!operatorConfigured ? (
          <p role="alert" className="mb-8 rounded-[var(--radius-control)] bg-alert-wash px-4 py-3 text-alert">
            Not ready to publish: set LEGAL_ENTITY_NAME, GRIEVANCE_OFFICER_NAME and CONTACT_EMAIL, and have a lawyer review
            this page before real users sign up.
          </p>
        ) : null}
        <article className="legal">{children}</article>
        <p className="mt-12 border-t border-line pt-5 text-meta text-ink-soft">
          {OPERATOR.entity || "The operator"}
          {OPERATOR.address ? `, ${OPERATOR.address}` : ""}
        </p>
      </main>
    </div>
  );
}
