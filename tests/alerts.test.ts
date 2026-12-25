import { readdirSync, readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Prisma } from "@/generated/prisma/client";
import { isHarmless, summarizeError } from "@/lib/error-summary";

type Row = { key: string; emailedAt: Date; repeats: number };
const rows = new Map<string, Row>();
let databaseDown: Error | null = null;
let sentToday = 0;
const sendEmail = vi.fn();
const errorAlert = {
  async create({ data }: { data: { key: string; emailedAt: Date } }) {
    if (databaseDown) throw databaseDown;
    if (rows.has(data.key)) throw new Prisma.PrismaClientKnownRequestError("exists", { code: "P2002", clientVersion: "7" });
    rows.set(data.key, { ...data, repeats: 0 });
  },
  findUniqueOrThrow: async ({ where }: { where: { key: string } }) => ({ ...rows.get(where.key)! }),
  async updateMany({ where, data }: { where: { key: string; emailedAt: { lte: Date } }; data: Partial<Row> }) {
    const row = rows.get(where.key)!;
    if (row.emailedAt > where.emailedAt.lte) return { count: 0 };
    Object.assign(row, data);
    return { count: 1 };
  },
  async update({ where, data }: { where: { key: string }; data: { emailedAt?: Date; repeats?: { increment: number } } }) {
    const row = rows.get(where.key)!;
    if (data.repeats) row.repeats += data.repeats.increment;
    if (data.emailedAt) row.emailedAt = data.emailedAt;
  },
};
vi.mock("@/lib/db", () => ({ db: { errorAlert } }));
vi.mock("@/lib/email", async (original) => ({ ...(await original<object>()), sendEmail }));
vi.mock("@/lib/rate-limit", () => ({ attemptsSince: async () => sentToday, recordAttempt: async () => void sentToday++ }));

/** Everything a patient-related error could carry. None of it may reach an email. */
const SECRETS = ["Priya", "priya@example.com", "chest pain", "cmxt9q2cp000bkgy5is1lq6ti", "hunter2"];
const leaky = Object.assign(
  new Error("Invalid `create()` { name: 'Priya', email: 'priya@example.com', reason: 'chest pain', id: 'cmxt9q2cp000bkgy5is1lq6ti' } postgres://u:hunter2@host"),
  { code: "P2003", meta: { target: "priya@example.com" }, digest: "123456" },
);
const load = async () => {
  vi.resetModules();
  return import("@/lib/alerts");
};
const emails = () => sendEmail.mock.calls.map(([to, m]) => ({ to, all: `${m.subject}\n${m.text}\n${m.html}`, ...m }));

describe("error summaries", () => {
  it("keep the useful part of a coding mistake", () => {
    const s = summarizeError(new TypeError("Cannot read properties of undefined (reading 'startsAt')"));
    expect(s.detail).toBe("Cannot read properties of undefined (reading 'startsAt')");
  });
  it("explain the outages seen so far", () => {
    expect(summarizeError(Object.assign(new Error("x"), { code: "P1000" })).meaning).toMatch(/DATABASE_URL/);
    expect(summarizeError(Object.assign(new Error("x"), { code: "EROFS" })).meaning).toMatch(/read-only/);
  });
  it("point at our own code, not the platform's", () => {
    const err = new Error("x");
    err.stack = `Error: x
    at t (/var/task/.next/server/chunks/ssr/src_app_actions_doctor_ts_1vt1.js:1:2983)
    at async t1 (/var/task/node_modules/next/dist/server.js:18:3454)
    at node:internal/timers:543:7
    at home (Priya)`;
    expect(summarizeError(err).frames).toEqual([".next/server/chunks/ssr/src_app_actions_doctor_ts_1vt1.js:1:2983"]);
  });
  it("never repeat an unfamiliar message", () => {
    for (const err of [leaky, new TypeError("Failed to parse URL from Priya"), new SyntaxError("Unexpected token 'P', \"Priya\" is not valid JSON"), "Priya", null]) {
      const out = JSON.stringify(summarizeError(err));
      for (const secret of SECRETS) expect(out).not.toContain(secret);
    }
  });
  it("skip what isn't a fault in the site", () => {
    expect(isHarmless(new Error('Failed to find Server Action "abc". This request might be from an older deployment.'))).toBe(true);
    expect(isHarmless(Object.assign(new Error("too big"), { statusCode: 413 }))).toBe(true);
    expect(isHarmless(leaky)).toBe(false);
  });
});

describe("alert emails", () => {
  beforeEach(() => {
    rows.clear();
    databaseDown = null;
    sentToday = 0;
    sendEmail.mockReset();
    vi.stubEnv("VERCEL_ENV", "production");
    vi.stubEnv("ALERT_EMAIL", "");
    vi.stubEnv("CONTACT_EMAIL", "owner@example.com");
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("say what broke and where, with no private details", async () => {
    const { reportCrash } = await load();
    await reportCrash(leaky, "/doctor/patients/[id]");
    const [email] = emails();
    expect(email.to).toBe("owner@example.com");
    expect(email.text).toContain("Where: /doctor/patients/[id]");
    expect(email.text).toContain("Error code: 123456");
    for (const secret of SECRETS) expect(email.all).not.toContain(secret);
  });

  it("don't send you to the logs for a crash in someone's browser", async () => {
    const { alertAbout } = await load();
    await alertAbout({ what: "A page crashed", inBrowser: true, err: new Error("Priya") });
    expect(emails()[0].text).toContain("the logs won't show it");
    expect(emails()[0].text).not.toContain("The logs have the full error");
    expect(emails()[0].all).not.toContain("vercel.com");
    expect(emails()[0].all).not.toContain("Priya");
  });

  it("come once per problem, then again after the quiet time with a count", async () => {
    vi.useFakeTimers({ now: new Date("2026-12-24T06:00:00Z") });
    const { alertAbout } = await load();
    const again = () => alertAbout({ what: "Upload failed", err: new Error("x") });
    await Promise.all([again(), again(), again()]);
    expect(sendEmail).toHaveBeenCalledTimes(1);
    vi.setSystemTime(new Date("2026-12-24T09:00:01Z"));
    await again();
    expect(sendEmail).toHaveBeenCalledTimes(2);
    expect(emails()[1].text).toContain("Since the last alert: 2 more times");
    await alertAbout({ what: "Something else", err: new Error("x") });
    expect(sendEmail).toHaveBeenCalledTimes(3);
  });

  it("still come when the database is down, once for the whole site", async () => {
    databaseDown = Object.assign(new Error("Authentication failed"), { code: "P1000" });
    const { reportCrash } = await load();
    for (const page of ["/patient", "/doctor", "/login"]) await reportCrash(databaseDown, page);
    expect(sendEmail).toHaveBeenCalledTimes(1);
    expect(emails()[0].subject).toContain("The database refused the password");
  });

  it("stop at the daily limit, so patients' emails still go out", async () => {
    const { alertAbout, DAILY_LIMIT } = await load();
    for (let i = 0; i < DAILY_LIMIT + 5; i++) await alertAbout({ what: `Problem ${i}`, err: new Error("x") });
    expect(sendEmail).toHaveBeenCalledTimes(DAILY_LIMIT);
  });

  it.each([["up", null], ["down", new Error("no database")]])(
    "are tried again after five minutes if sending fails, with the database %s",
    async (_, outage) => {
      vi.useFakeTimers({ now: new Date("2026-12-24T06:00:00Z") });
      databaseDown = outage;
      const { alertAbout } = await load();
      const fail = () => alertAbout({ what: "Upload failed", err: new Error("x") });
      sendEmail.mockRejectedValueOnce(new Error("Gmail is down"));
      await fail();
      await fail();
      expect(sendEmail).toHaveBeenCalledTimes(1);
      expect(sentToday).toBe(0); // a failed send doesn't use up the daily limit
      vi.setSystemTime(new Date("2026-12-24T06:05:01Z"));
      await fail();
      await fail();
      expect(sendEmail).toHaveBeenCalledTimes(2);
    },
  );

  it("are off outside production unless asked for", async () => {
    vi.stubEnv("VERCEL_ENV", "preview");
    const { alertAbout } = await load();
    await alertAbout({ what: "Upload failed", err: new Error("x") });
    expect(sendEmail).not.toHaveBeenCalled();
  });

  it("have fixed titles everywhere in the code, so none can carry a name or id", () => {
    const files = readdirSync("src", { recursive: true }).map(String).filter((f) => /\.tsx?$/.test(f) && !f.includes("generated"));
    const calls = files.flatMap((f) => [...readFileSync(`src/${f}`, "utf8").matchAll(/(?<!function )reportProblem\((.)/g)].map((m) => `${f}: ${m[1]}`));
    expect(calls.length).toBeGreaterThan(9);
    expect(calls.filter((c) => !c.endsWith('"'))).toEqual([]);
  });
});
