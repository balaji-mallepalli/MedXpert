"use client";

import { useEffect } from "react";

/** Shown in place of a page that failed, instead of the browser's bare error screen. */
export default function ErrorPage({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto max-w-lg px-5 py-16">
      <h1 className="text-2xl font-semibold">This page didn&apos;t load</h1>
      <p className="mt-2 text-ink-soft">Something failed on our side. Your saved records and appointments aren&apos;t affected.</p>
      <button type="button" onClick={() => retry()} className="btn btn-primary mt-6">
        Try again
      </button>
      {error.digest ? <p className="mt-6 text-meta text-ink-faint">Error code: {error.digest}</p> : null}
    </div>
  );
}
