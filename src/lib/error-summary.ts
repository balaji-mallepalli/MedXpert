/**
 * What an alert email may say about an error. Error messages can quote names,
 * emails or whatever a patient typed, so the message itself is never used. Only
 * details that match a known harmless shape get through.
 */
export type ErrorSummary = {
  name: string;
  code?: string;
  /** What it means, in plain words, when we know. */
  meaning?: string;
  /** For programming mistakes: which bit of code tripped, never a value. */
  detail?: string;
  /** Matches the "Error code" people see on the error page. */
  digest?: string;
  frames: string[];
  /** The whole site is affected, so it's one problem wherever it shows up. */
  siteWide: boolean;
};

const SITE_WIDE: Record<string, string> = {
  P1000: "The database refused the password. DATABASE_URL in Vercel may be out of date.",
  P1001: "The database couldn't be reached.",
  P1002: "The database took too long to answer.",
  P1017: "The database closed the connection.",
  P2021: "The database is missing a table, so a migration may not have run.",
  P2022: "The database is missing a column, so a migration may not have run.",
  P2024: "The database had no free connections.",
  ECONNREFUSED: "A service the site depends on refused the connection.",
  ENOTFOUND: "A service the site depends on couldn't be found.",
  ETIMEDOUT: "A service the site depends on took too long to answer.",
  EAUTH: "Gmail refused the app password. Check SMTP_USER and SMTP_PASSWORD in Vercel.",
};
const LOCAL: Record<string, string> = {
  EROFS: "The site tried to write to the server's read-only disk.",
  EENVELOPE: "The mail service refused the recipient's address.",
};
/** Fixed messages from our own code and libraries, matched by how they start. */
const KNOWN_STARTS: [start: string, meaning: string][] = [
  ["No model answered within", "None of the AI models answered in time."],
  ["No email service is set up", "Email isn't set up. Check SMTP_USER and SMTP_PASSWORD in Vercel."],
  ["Vercel Blob: Access denied", "The file storage refused access."],
  ["Vercel Blob: No blob credentials", "The file storage isn't connected to the site."],
  ["Vercel Blob: This store does not exist", "The file storage no longer exists."],
  ["Vercel Blob: This store has been suspended", "The file storage is suspended."],
];
/** These come from the JavaScript engine and can only quote names used in our code. */
const CODE_MISTAKES = [
  /^Cannot (read|set) properties of (undefined|null) \((reading|setting) '[A-Za-z_$][\w$]{0,40}'\)$/,
  /^[A-Za-z_$][\w$.()]{0,60} is not (a function|defined|iterable|a constructor)$/,
];

const text = (value: unknown, shape: RegExp) =>
  (typeof value === "string" || typeof value === "number") && shape.test(String(value)) ? String(value) : undefined;

export function summarizeError(err: unknown): ErrorSummary {
  const e = (typeof err === "object" && err !== null ? err : {}) as Record<string, unknown>;
  const cause = (typeof e.cause === "object" && e.cause !== null ? e.cause : {}) as Record<string, unknown>;
  const message = typeof e.message === "string" ? e.message : "";
  const CODE = /^[A-Z0-9_]{2,40}$/;
  const code = text(e.code, CODE) ?? text(cause.code, CODE) ?? text(e.status, /^[45]\d\d$/);
  const siteWide = Boolean(code && Object.hasOwn(SITE_WIDE, code));
  return {
    name: text(e.name, /^[A-Za-z]{1,60}$/) ?? "Error",
    code,
    meaning:
      (code && (siteWide ? SITE_WIDE[code] : Object.hasOwn(LOCAL, code) ? LOCAL[code] : undefined)) ||
      KNOWN_STARTS.find(([start]) => message.startsWith(start))?.[1],
    detail: CODE_MISTAKES.some((shape) => shape.test(message)) ? message : undefined,
    digest: text(e.digest, /^[\w-]{1,40}$/),
    frames: (typeof e.stack === "string" ? e.stack : "")
      .split("\n")
      .flatMap((line) => line.match(/^\s+at .*?\(?\/var\/task\/([\w./@[\]~+-]*:\d+:\d+)\)?$/)?.[1] ?? [])
      .filter((file) => !file.startsWith("node_modules/"))
      .slice(0, 3),
    siteWide,
  };
}

/** Things that aren't the site breaking: tabs left open across an update, visitors who leave, oversized requests. */
export function isHarmless(err: unknown) {
  const e = (typeof err === "object" && err !== null ? err : {}) as Record<string, unknown>;
  const message = typeof e.message === "string" ? e.message : "";
  return (
    message.startsWith("Failed to find Server Action") ||
    e.name === "AbortError" ||
    e.name === "ResponseAborted" ||
    e.statusCode === 413
  );
}
