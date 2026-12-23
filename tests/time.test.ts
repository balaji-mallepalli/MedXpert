import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { addDays, clinicInstant, dateOnly, fmt, isDayOff, isISODate, openSlots, weekdayOf } from "@/lib/time";

const weekdays = { workDays: [1, 2, 3, 4, 5], workStart: "09:00", workEnd: "12:00", slotMinutes: 30 };

describe("clinic time", () => {
  it("reads times in India time, whatever the server's timezone", () => {
    expect(clinicInstant("2027-01-04", "09:00").toISOString()).toBe("2027-01-04T03:30:00.000Z");
  });

  it("knows the weekday of a date", () => {
    expect(weekdayOf("2027-01-04")).toBe(1); // Monday
    expect(weekdayOf("2027-01-03")).toBe(0); // Sunday
  });

  it("validates ISO dates", () => {
    expect(isISODate("2027-01-04")).toBe(true);
    expect(isISODate("4/1/2027")).toBe(false);
    expect(isISODate("2027-13-45")).toBe(false);
  });

  it("formats in India time", () => {
    expect(fmt.time(new Date("2027-01-04T03:30:00Z"))).toBe("9:00 AM");
  });
});

describe("openSlots", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2027-01-01T00:00:00Z"));
  });
  afterEach(() => vi.useRealTimers());

  it("lists every slot of a working day", () => {
    const labels = openSlots(weekdays, "2027-01-04", []).map(fmt.time);
    expect(labels).toEqual(["9:00 AM", "9:30 AM", "10:00 AM", "10:30 AM", "11:00 AM", "11:30 AM"]);
  });

  it("returns nothing on a day off", () => {
    expect(openSlots(weekdays, "2027-01-03", [])).toEqual([]);
  });

  it("hides booked slots", () => {
    const taken = [{ startsAt: clinicInstant("2027-01-04", "10:00"), endsAt: clinicInstant("2027-01-04", "10:30") }];
    const labels = openSlots(weekdays, "2027-01-04", taken).map(fmt.time);
    expect(labels).not.toContain("10:00 AM");
    expect(labels).toHaveLength(5);
  });

  it("doesn't offer a slot that ends after closing", () => {
    const labels = openSlots({ ...weekdays, workEnd: "11:45" }, "2027-01-04", []).map(fmt.time);
    expect(labels.at(-1)).toBe("11:00 AM");
  });

  it("skips slots less than 30 minutes away", () => {
    vi.setSystemTime(clinicInstant("2027-01-04", "09:45"));
    const labels = openSlots(weekdays, "2027-01-04", []).map(fmt.time);
    expect(labels[0]).toBe("10:30 AM");
  });

  it("leaves out the break and starts again right after it", () => {
    const labels = openSlots({ ...weekdays, slotMinutes: 45, breakStart: "10:00", breakEnd: "10:20" }, "2027-01-04", []).map(fmt.time);
    expect(labels).toEqual(["9:00 AM", "10:20 AM", "11:05 AM"]);
  });

  it("doesn't offer a time that runs into a visit booked under older hours", () => {
    const taken = [{ startsAt: clinicInstant("2027-01-04", "09:45"), endsAt: clinicInstant("2027-01-04", "10:15") }];
    const labels = openSlots(weekdays, "2027-01-04", taken).map(fmt.time);
    expect(labels).toEqual(["9:00 AM", "10:30 AM", "11:00 AM", "11:30 AM"]);
  });
});

describe("days off", () => {
  const leave = [{ startDate: dateOnly("2026-12-24"), endDate: dateOnly("2027-01-01") }];
  it("include the first and last day, and nothing outside", () => {
    expect(["2026-12-23", "2026-12-24", "2026-12-30", "2027-01-01", "2027-01-02"].map((d) => isDayOff(d, leave))).toEqual([
      false, true, true, true, false,
    ]);
  });
  it("count days across a new year", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });
});
