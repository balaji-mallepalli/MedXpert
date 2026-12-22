import { afterEach, describe, expect, it, vi } from "vitest";

const findMany = vi.fn();
const updateMany = vi.fn();
const sendEmail = vi.fn();
vi.mock("@/lib/db", () => ({ db: { appointment: { findMany, updateMany } } }));
vi.mock("@/lib/email", async (original) => ({ ...(await original<object>()), sendEmail }));

const { sendReminders } = await import("@/lib/reminders");

const visit = (id: string) => ({
  id,
  startsAt: new Date("2026-12-24T05:00:00Z"),
  patient: { user: { name: id, email: `${id}@example.com` } },
  doctor: { id: "d1", clinicName: null, clinicAddress: null, city: null, user: { name: "Rao", email: "rao@example.com" } },
});

describe("sendReminders", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("covers visits up to the end of tomorrow in the clinic's time", async () => {
    vi.useFakeTimers({ now: new Date("2026-12-23T12:30:00Z") }); // 6 PM in India
    vi.spyOn(console, "info").mockImplementation(() => {});
    findMany.mockResolvedValue([]);
    await sendReminders();
    expect(findMany.mock.lastCall![0].where.startsAt).toEqual({
      gt: new Date("2026-12-23T12:30:00Z"),
      lt: new Date("2026-12-24T18:30:00Z"), // midnight in India
    });
  });

  it("still sends the others when one fails, and unmarks the failed one", async () => {
    vi.spyOn(console, "info").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
    findMany.mockResolvedValue([visit("bad"), visit("good")]);
    updateMany.mockResolvedValue({ count: 1 });
    sendEmail.mockImplementation(async (to: string) => {
      if (to.startsWith("bad")) throw new Error("refused");
    });
    expect(await sendReminders()).toEqual({ sent: 1, failed: 1 });
    const unmarked = updateMany.mock.calls.filter(([q]) => q.data.reminderSentAt === null).map(([q]) => q.where.id);
    expect(unmarked).toEqual(["bad"]);
  });
});
