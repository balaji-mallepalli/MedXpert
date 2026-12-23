"use client";

import { Analytics as VercelAnalytics, type BeforeSendEvent } from "@vercel/analytics/next";
import { analyticsAddress } from "@/lib/analytics-address";

function withoutPrivateDetails(event: BeforeSendEvent) {
  const url = analyticsAddress(event.url);
  return url ? { ...event, url } : null;
}

/** Counts page visits. Use this one, never Vercel's directly: it sends addresses as they are. */
export function Analytics() {
  return <VercelAnalytics beforeSend={withoutPrivateDetails} />;
}
