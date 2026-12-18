import { MedicineRow } from "./medical";
import { fmt } from "@/lib/time";

export type PrescriptionView = {
  id: string;
  diagnosis: string | null;
  advice: string | null;
  startDate: Date;
  endDate: Date;
  createdAt: Date;
  heading: string; // "Dr. Ananya Rao, General Medicine" or the patient's name
  items: (Parameters<typeof MedicineRow>[0]["item"] & { id: string })[];
};

export function PrescriptionCard({ p, active }: { p: PrescriptionView; active: boolean }) {
  return (
    <article className={`panel overflow-hidden ${active ? "" : "opacity-85"}`}>
      <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-line-soft bg-paper/60 px-5 py-3.5">
        <div>
          <p className="font-bold">{p.heading}</p>
          {p.diagnosis ? <p className="text-[0.925rem] text-ink-soft">For: {p.diagnosis}</p> : null}
        </div>
        <p className="text-[0.9rem] text-ink-soft tnum">
          {fmt.calendar(p.startDate)} to {fmt.calendar(p.endDate)}
        </p>
      </header>
      <div className="rows px-5">
        {p.items.map((item) => (
          <MedicineRow key={item.id} item={item} />
        ))}
      </div>
      {p.advice ? (
        <p className="border-t border-line-soft px-5 py-3.5 text-[0.95rem]">
          <span className="font-bold">Advice: </span>
          {p.advice}
        </p>
      ) : null}
    </article>
  );
}
