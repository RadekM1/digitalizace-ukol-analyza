import type { ReactNode } from "react";
import { rich, texts } from "@/lib/texts";

type EvidenceSource = { fn: string; file: string; sql: string };

export function Evidence({
  title,
  description,
  sources,
  children,
}: {
  title: string;
  description?: ReactNode;
  sources: EvidenceSource[];
  children: ReactNode;
}) {
  return (
    <section>
      <h2 className="text-xl font-semibold">{title}</h2>
      {description && <p className="mt-1 max-w-3xl text-sm leading-6 text-secondary">{description}</p>}
      <div className="mt-4 flex flex-col gap-4">{children}</div>
      {sources.map((source) => (
        <details key={source.fn} className="mt-3 text-sm">
          <summary className="cursor-pointer text-muted hover:text-foreground">
            {rich(texts.spolecne.dukaz, { funkce: source.fn, soubor: source.file })}
          </summary>
          <pre className="mt-2 overflow-x-auto rounded-md border border-line bg-subtle p-4 font-mono text-xs leading-5">
            <code>{source.sql}</code>
          </pre>
        </details>
      ))}
    </section>
  );
}
