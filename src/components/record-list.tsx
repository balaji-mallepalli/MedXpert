import { FileIcon } from "./icons";
import { RECORD_TYPES } from "@/lib/constants";
import { fmt } from "@/lib/time";

type Record = {
  id: string;
  title: string;
  type: keyof typeof RECORD_TYPES;
  description: string | null;
  recordDate: Date;
  fileName: string;
  sizeBytes: number;
  uploadedBy: { name: string; role: "PATIENT" | "DOCTOR" | "ADMIN" };
};

function size(bytes: number) {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function RecordList({
  records,
  renderAction,
}: {
  records: (Record & { canDelete?: boolean })[];
  renderAction?: (r: Record & { canDelete?: boolean }) => React.ReactNode;
}) {
  return (
    <ul className="panel rows">
      {records.map((r) => (
        <li key={r.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4">
          <FileIcon className="shrink-0 text-ink-faint" />
          <div className="min-w-40 flex-1 [overflow-wrap:anywhere]">
            <a href={`/api/files/${r.id}`} target="_blank" rel="noopener" className="font-medium hover:text-teal-deep hover:underline">
              {r.title}
            </a>
            <p className="text-ui text-ink-soft">
              {RECORD_TYPES[r.type]}, {fmt.calendar(r.recordDate)}, {size(r.sizeBytes)}
              {r.uploadedBy.role === "DOCTOR" ? `, added by Dr. ${r.uploadedBy.name}` : ""}
            </p>
            {r.description ? <p className="mt-1 text-ui">{r.description}</p> : null}
          </div>
          <div className="flex gap-2">
            <a href={`/api/files/${r.id}`} target="_blank" rel="noopener" className="btn btn-outline btn-sm">
              Open
            </a>
            {renderAction?.(r)}
          </div>
        </li>
      ))}
    </ul>
  );
}
