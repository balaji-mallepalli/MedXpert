import Form from "next/form";
import Link from "next/link";
import { Search } from "@/components/icons";
import { SPECIALIZATIONS } from "@/lib/constants";
import type { DoctorSearch } from "@/lib/doctor-search";

const PATH = "/patient/appointments/book";

/** The search lives in the URL, so it survives a reload, the back button and links from the symptom checker. */
export function DoctorSearchForm({ search, cities }: { search: DoctorSearch; cities: string[] }) {
  const cityOptions = search.city && !cities.includes(search.city) ? [search.city, ...cities] : cities;
  return (
    <Form action={PATH} role="search" key={JSON.stringify(search)} className="panel grid grid-cols-2 items-end gap-4 p-5 lg:grid-cols-[1.5fr_1fr_1fr_auto]">
      <div className="col-span-2 lg:col-span-1">
        <label htmlFor="q" className="label">
          Doctor, clinic or area
        </label>
        <input id="q" name="q" type="search" className="field" maxLength={100} defaultValue={search.q} autoComplete="off" />
      </div>
      <div>
        <label htmlFor="city" className="label">
          City
        </label>
        <select id="city" name="city" className="field" defaultValue={search.city}>
          <option value="">All cities</option>
          {cityOptions.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="specialization" className="label">
          Specialty
        </label>
        <select id="specialization" name="specialization" className="field" defaultValue={search.specialization}>
          <option value="">All specialties</option>
          {SPECIALIZATIONS.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>
      <button type="submit" className="btn btn-primary col-span-2 lg:col-span-1">
        <Search size={18} /> Search
      </button>
    </Form>
  );
}

/** Nothing matched: say what was searched, and offer the nearest wider searches. */
export function NoDoctors({ search }: { search: DoctorSearch }) {
  const link = (over: Partial<DoctorSearch>) => {
    const params = new URLSearchParams(Object.entries({ ...search, ...over }).filter(([, v]) => v));
    return `${PATH}${params.size ? `?${params}` : ""}`;
  };
  const what = search.specialization ? `${search.specialization} doctors` : "doctors";
  return (
    <div className="panel p-8 text-center">
      <p className="font-display text-lg font-semibold">
        No {what} found{search.q ? ` for “${search.q}”` : ""}
        {search.city ? ` in ${search.city}` : ""}
      </p>
      <p className="mt-1 text-ink-soft">Try a wider search</p>
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        {search.q && (search.city || search.specialization) ? (
          <Link href={link({ q: "" })} className="btn btn-outline btn-sm">
            Without “{search.q}”
          </Link>
        ) : null}
        {search.city && (search.q || search.specialization) ? (
          <Link href={link({ city: "" })} className="btn btn-outline btn-sm">
            All cities
          </Link>
        ) : null}
        {search.specialization && (search.q || search.city) ? (
          <Link href={link({ specialization: "" })} className="btn btn-outline btn-sm">
            All specialties
          </Link>
        ) : null}
        <Link href={PATH} className="btn btn-outline btn-sm">
          Show every doctor
        </Link>
      </div>
    </div>
  );
}
