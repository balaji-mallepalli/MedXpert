import Link from "next/link";
import { getCurrentUser, homeFor } from "@/lib/auth";
import { ResendButton } from "./resend-button";

/** Until the email is confirmed: patients can't book, and doctors can't be approved. */
export async function EmailNotice() {
  const user = await getCurrentUser();
  if (!user || user.emailVerifiedAt) return null;
  return (
    <div role="status" className="mb-8 rounded-[var(--radius-panel)] bg-amber-wash px-5 py-4">
      <p className="font-medium text-amber">Confirm your email</p>
      <p className="mt-1 text-ui text-ink-soft">
        We sent a link to <span className="font-medium text-ink">{user.email}</span>.{" "}
        {user.role === "DOCTOR"
          ? "We can't approve your profile until you open it."
          : "Open it to start booking doctors."}
      </p>
      <ResendButton />
      {user.role !== "ADMIN" ? (
        <p className="mt-3 text-ui text-ink-soft">
          Wrong address?{" "}
          <Link href={`${homeFor(user.role)}/profile#email`} className="link">
            Change it
          </Link>
        </p>
      ) : null}
    </div>
  );
}
