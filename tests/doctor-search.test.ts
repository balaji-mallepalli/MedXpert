import { describe, expect, it } from "vitest";
import { normalizeCity } from "@/lib/cities";
import { clinicLine, doctorSearchWhere, parseDoctorSearch } from "@/lib/doctor-search";

describe("city names", () => {
  it("gives one city one spelling", () => {
    for (const typed of ["bangalore", " Bengaluru ", "BANGALORE"]) expect(normalizeCity(typed)).toBe("Bengaluru");
    expect(normalizeCity("vizag")).toBe("Visakhapatnam");
    expect(normalizeCity("navi  mumbai")).toBe("Navi Mumbai");
  });

  it("accepts towns that aren't in the list", () => {
    expect(normalizeCity("bhimavaram")).toBe("Bhimavaram");
    expect(normalizeCity("")).toBe("");
  });
});

describe("doctor search", () => {
  it("reads the URL and drops what isn't a real option", () => {
    expect(parseDoctorSearch({ q: " rao ", city: "bangalore", specialization: "Cardiology" })).toEqual({
      q: "rao",
      city: "Bengaluru",
      specialization: "Cardiology",
    });
    expect(parseDoctorSearch({ q: ["a", "b"], specialization: "Astrology" })).toEqual({ q: "", city: "", specialization: "" });
  });

  it("needs every word to match, and ignores 'Dr.'", () => {
    const where = doctorSearchWhere({ q: "Dr. Rao, Banjara", city: "", specialization: "" });
    expect(where.AND).toHaveLength(2);
    expect(where).not.toHaveProperty("city");
  });

  it("writes the clinic on one line, skipping gaps", () => {
    expect(clinicLine({ clinicName: "Lotus", clinicAddress: null, city: "Hyderabad" })).toBe("Lotus, Hyderabad");
    expect(clinicLine({ clinicName: null, city: null })).toBe("");
  });
});
