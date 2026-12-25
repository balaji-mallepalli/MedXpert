import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Search } from "@/components/icons";
import { EmptyState, PageHeader, Skeleton } from "@/components/medical";
import { requireDoctor } from "@/lib/auth";
import { db } from "@/lib/db";
import { ageFrom, fmt } from "@/lib/time";

export const metadata: Metadata = { title: "Patients" };

export default function PatientsPage({ searchParams }: PageProps<"/doctor/patients">) {
  return (
    <>
      <PageHeader title="Patients" description="Everyone who has booked with you" />
      <Suspense fallback={<Skeleton className="h-96" />}>
        <PatientList searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function PatientList({ searchParams }: { searchParams: PageProps<"/doctor/patients">["searchParams"] }) {
  const me = await requireDoctor();
  const { q } = await searchParams;
  const query = typeof q === "string" ? q.trim().slice(0, 80) : "";

  const patients = await db.patient.findMany({
    where: {
      appointments: { some: { doctorId: me.doctorId } },
      ...(query ? { user: { name: { contains: query, mode: "insensitive" as const } } } : {}),
    },
    orderBy: { user: { name: "asc" } },
    select: {
      id: true,
      dateOfBirth: true,
      gender: true,
      user: { select: { name: true, phone: true } },
      appointments: {
        where: { doctorId: me.doctorId, status: { not: "CANCELLED" } },
        orderBy: { startsAt: "desc" },
        select: { startsAt: true, status: true },
      },
    },
  });
  const now = new Date();

  return (
    <>
      <form className="relative mb-5 max-w-md" role="search">
        <label htmlFor="q" className="sr-only">
          Search patients by name
        </label>
        <Search className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-faint" size={18} />
        <input id="q" name="q" defaultValue={query} placeholder="Search by name" className="field pl-10" />
      </form>
      {patients.length ? (
        <div className="panel overflow-x-auto">
          <table className="w-full text-left sm:min-w-[40rem]">
            <thead className="border-b border-line text-meta text-ink-soft">
              <tr className="max-sm:hidden">
                <th className="px-5 py-3 font-medium">Name</th>
                <th className="px-5 py-3 font-medium">Age and sex</th>
                <th className="px-5 py-3 font-medium">Last visit</th>
                <th className="px-5 py-3 font-medium">Next visit</th>
              </tr>
            </thead>
            <tbody className="rows">
              {patients.map((p) => {
                const last = p.appointments.find((a) => a.startsAt <= now);
                const next = [...p.appointments].reverse().find((a) => a.startsAt > now && a.status === "SCHEDULED");
                return (
                  <tr key={p.id} className="hover:bg-paper">
                    <td className="px-5 py-3.5">
                      <Link href={`/doctor/patients/${p.id}`} className="font-medium hover:text-teal-deep hover:underline">
                        {p.user.name}
                      </Link>
                      <span className="block text-meta text-ink-soft">{p.user.phone}</span>
                      {/* On a phone the other columns move in here */}
                      <span className="mt-1 block text-ui text-ink-soft tnum sm:hidden">
                        {ageFrom(p.dateOfBirth)}, {p.gender.toLowerCase()}. Last visit: {last ? fmt.date(last.startsAt) : "none yet"}
                      </span>
                      {next ? (
                        <span className="block text-ui tnum sm:hidden">
                          Next visit: {fmt.day(next.startsAt)}, {fmt.time(next.startsAt)}
                        </span>
                      ) : null}
                    </td>
                    <td className="px-5 py-3.5 tnum max-sm:hidden">
                      {ageFrom(p.dateOfBirth)}, {p.gender.toLowerCase()}
                    </td>
                    <td className="px-5 py-3.5 tnum max-sm:hidden">{last ? fmt.date(last.startsAt) : "None yet"}</td>
                    <td className="px-5 py-3.5 tnum max-sm:hidden">{next ? `${fmt.day(next.startsAt)}, ${fmt.time(next.startsAt)}` : "None"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="panel">
          <EmptyState title={query ? `No patients named “${query}”` : "No patients yet"}>
            {query ? "Check the spelling or clear the search." : "Patients appear here once they book with you."}
          </EmptyState>
        </div>
      )}
    </>
  );
}
