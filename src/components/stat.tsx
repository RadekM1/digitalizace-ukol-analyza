import type { ReactNode } from "react";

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

export function Verdict({ value }: { value: "lepší" | "horší" | "stejné" }) {
  const color = value === "lepší" ? "bg-good" : value === "horší" ? "bg-critical" : "bg-(--axis)";
  const icon = value === "lepší" ? "▲" : value === "horší" ? "▼" : "●";
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <span className={`inline-flex size-4 items-center justify-center rounded-full text-[9px] text-white ${color}`}>
        {icon}
      </span>
      {value}
    </span>
  );
}

export function Flag({ on }: { on: boolean }) {
  return on ? <span className="font-semibold">✔</span> : <span className="text-muted">·</span>;
}
