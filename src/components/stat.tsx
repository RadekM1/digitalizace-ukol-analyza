import type { ReactNode } from "react";
import { texts } from "@/lib/texts";

export function StatGrid({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-2 gap-4 md:grid-cols-4">{children}</div>;
}

export function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="rounded-lg border border-line bg-surface p-4">
      <p className="text-2xl font-semibold">{value}</p>
      <p className="mt-1 text-sm text-secondary">{label}</p>
      {note && <p className="mt-1 text-xs text-muted">{note}</p>}
    </div>
  );
}

export function Verdict({ value }: { value: keyof typeof texts.spolecne.hodnoceni }) {
  const color = value === "lepsi" ? "bg-good" : value === "horsi" ? "bg-critical" : "bg-(--axis)";
  const icon = value === "lepsi" ? "▲" : value === "horsi" ? "▼" : "●";
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <span className={`inline-flex size-4 items-center justify-center rounded-full text-[9px] text-white ${color}`}>
        {icon}
      </span>
      {texts.spolecne.hodnoceni[value]}
    </span>
  );
}

export function Flag({ on }: { on: boolean }) {
  return on ? <span className="font-semibold">✔</span> : <span className="text-muted">·</span>;
}
