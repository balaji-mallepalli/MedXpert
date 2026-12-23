import type { Instrumentation } from "next";

/** Next.js calls this for every server error that nothing caught. */
export const onRequestError: Instrumentation.onRequestError = async (err, _request, context) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { reportCrash } = await import("./lib/alerts");
  // routePath is the page's pattern, like /doctor/patients/[id]. The request's own path has real ids and searches.
  await reportCrash(err, context.routePath);
};
