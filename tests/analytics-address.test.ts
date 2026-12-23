import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { analyticsAddress } from "@/lib/analytics-address";

const site = "https://x.example";

describe("analyticsAddress", () => {
  it("drops searches, codes and anchors", () => {
    expect(analyticsAddress(`${site}/reset-password?token=secret`)).toBe(`${site}/reset-password`);
    expect(analyticsAddress(`${site}/patient/appointments/book?city=Pune&specialization=Psychiatry#top`)).toBe(
      `${site}/patient/appointments/book`,
    );
  });

  it("hides ids, whatever they look like", () => {
    for (const id of ["cmxt9q2cp000bkgy5is1lq6ti", "abcdefghijklmnopqrstuvwxy", "42", "Priya%20Sharma"])
      expect(analyticsAddress(`${site}/doctor/patients/${id}`)).toBe(`${site}/doctor/patients/[id]`);
  });

  it("sends nothing when the address can't be read", () => {
    expect(analyticsAddress("not an address")).toBeNull();
  });

  it("keeps the name of every page in the app, and hides every changing part", () => {
    const pages = readdirSync("src/app", { recursive: true })
      .map((f) => String(f).replaceAll("\\", "/"))
      .filter((f) => /(^|\/)page\.tsx$/.test(f))
      .map((f) => "/" + f.split("/").slice(0, -1).filter((p) => !p.startsWith("(")).join("/"));
    expect(pages.length).toBeGreaterThan(15);
    for (const page of pages) {
      const visited = page.replace(/\[[^\]]+\]/g, "cmxt9q2cp000bkgy5is1lq6ti");
      expect(analyticsAddress(site + visited)).toBe(site + page.replace(/\[[^\]]+\]/g, "[id]"));
    }
  });
});
