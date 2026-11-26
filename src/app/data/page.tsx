import Link from "next/link";
import { ProdejeTable } from "@/components/prodeje-table";
import { columnKinds, getProdejePapyraRows, MAX_EXPORT_ROWS, prodejePapyraColumns } from "@/lib/prodeje-papyra-table";
import { texts } from "@/lib/texts";

export default async function DataPage() {
  const { rows, total } = await getProdejePapyraRows({ dir: "asc", filtry: [], offset: 0 });
  return (
    <main className="flex w-full flex-col px-6 py-10">
      <Link href="/" className="text-sm text-muted hover:text-foreground">
        {texts.spolecne.zpetNaOtazky}
      </Link>
      <h1 className="mt-6 text-3xl font-semibold tracking-tight">{texts.data.nadpis}</h1>
      <p className="mt-2 max-w-4xl text-sm text-secondary">{texts.data.popis}</p>
      <ProdejeTable
        initialRows={rows}
        initialTotal={total}
        columns={prodejePapyraColumns}
        columnKinds={columnKinds}
        maxExportRows={MAX_EXPORT_ROWS}
        texts={texts.data.tabulka}
      />
    </main>
  );
}
