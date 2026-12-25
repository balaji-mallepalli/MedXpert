import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const sendReminders = vi.fn(async () => ({ sent: 2, failed: 0 }));
vi.mock("@/lib/db", () => ({ db: {} }));
vi.mock("@/lib/reminders", () => ({ sendReminders }));

const mail = await import("@/lib/appointment-emails");
const { GET } = await import("@/app/api/cron/reminders/route");

const visit = {
  startsAt: new Date("2026-12-24T05:00:00Z"), // 10:30 AM in India
  patient: { user: { name: "Priya <b>Sharma</b>", email: "priya@example.com" } },
  doctor: {
    id: "d1",
    clinicName: "Lotus Clinic",
    clinicAddress: "12 Main Road",
    city: "Hyderabad",
    user: { name: "Ananya Rao", email: "ananya@example.com" },
  },
};

describe("appointment emails", () => {
  it("tell the patient when, who and where, in the clinic's time", () => {
    for (const m of [mail.bookedForPatient(visit), mail.reminderForPatient(visit), mail.cancelledForPatient(visit)]) {
      expect(m.subject).toContain("Dr. Ananya Rao");
      expect(m.subject).toContain("10:30");
      expect(m.text).toMatch(/When: Thursday,? 24 December at 10:30/);
      expect(m.text).toContain("Where: Lotus Clinic, 12 Main Road, Hyderabad");
    }
  });

  it("leave out the place when the doctor hasn't given one", () => {
    const doctor = { ...visit.doctor, clinicName: null, clinicAddress: null, city: null };
    expect(mail.bookedForPatient({ ...visit, doctor }).text).not.toContain("Where:");
  });

  it("don't offer another time with a doctor who has left", () => {
    const m = mail.doctorLeftForPatient(visit);
    expect(m.text).toContain("Please don't travel");
    expect(m.text).toMatch(/Find another doctor: \S+\/patient\/appointments\/book$/m);
    expect(m.html).not.toContain("doctor=d1");
  });

  it("can't have HTML slipped in through a name", () => {
    const { html } = mail.bookedForDoctor(visit);
    expect(html).toContain("Priya &lt;b&gt;Sharma&lt;/b&gt;");
    expect(html).not.toContain("<b>Sharma");
  });
});

describe("the daily reminder job", () => {
  const call = (authorization?: string) =>
    GET(new Request("https://x.example/api/cron/reminders", { headers: authorization ? { authorization } : {} }));
  beforeEach(() => {
    sendReminders.mockClear();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("only runs for Vercel", async () => {
    vi.stubEnv("CRON_SECRET", "right-secret");
    expect((await call()).status).toBe(401);
    expect((await call("Bearer wrong")).status).toBe(401);
    expect(sendReminders).not.toHaveBeenCalled();
    expect((await call("Bearer right-secret")).status).toBe(200);
  });

  it("refuses everyone when no secret is set", async () => {
    vi.stubEnv("CRON_SECRET", "");
    expect((await call("Bearer ")).status).toBe(503);
    expect(sendReminders).not.toHaveBeenCalled();
  });
});
