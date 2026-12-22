import type { Prisma } from "@/generated/prisma/client";
import { normalizeCity } from "./cities";
import { SPECIALIZATIONS } from "./constants";

export type DoctorSearch = { q: string; city: string; specialization: string };

const one = (v: string | string[] | undefined) => (typeof v === "string" ? v.trim().slice(0, 100) : "");

/** Reads the search from the page's URL, ignoring anything that isn't a real option. */
export function parseDoctorSearch(params: Record<string, string | string[] | undefined>): DoctorSearch {
  const specialization = one(params.specialization);
  return {
    q: one(params.q),
    city: normalizeCity(one(params.city)),
    specialization: (SPECIALIZATIONS as readonly string[]).includes(specialization) ? specialization : "",
  };
}

/** Every word must match the doctor's name, their clinic or its address, in any order. */
export function doctorSearchWhere({ q, city, specialization }: DoctorSearch): Prisma.DoctorWhereInput {
  const words = q.split(/[\s,]+/).filter((w) => w && !/^dr\.?$/i.test(w));
  return {
    ...(city ? { city } : {}),
    ...(specialization ? { specialization } : {}),
    AND: words.map((w) => {
      const match = { contains: w, mode: "insensitive" as const };
      return { OR: [{ user: { name: match } }, { clinicName: match }, { clinicAddress: match }] };
    }),
  };
}

/** "Lotus Clinic, 12 Main Road, Hyderabad", from whichever parts are filled in. */
export function clinicLine(d: { clinicName: string | null; clinicAddress?: string | null; city: string | null }) {
  return [d.clinicName, d.clinicAddress, d.city].filter(Boolean).join(", ");
}
