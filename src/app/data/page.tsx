import Link from "next/link";
import { ProdejeTable } from "@/components/prodeje-table";
import {
  getProdejePapyraPage,
  PAGE_SIZE,
  prodejePapyraColumns,
  tableSearchParamsSchema,
} from "@/lib/prodeje-papyra-table";

export default async function DataPage({ searchParams }: PageProps<"/data">) {
  const params = tableSearchParamsSchema.parse(await searchParams);
  const { rows, total } = await getProdejePapyraPage(params);
  return (
    <main className="flex w-full flex-col px-6 py-10">
      <Link href="/" className="text-sm text-muted hover:text-foreground">
        ← Všechny otázky
      </Link>
      <h1 className="mt-6 text-3xl font-semibold tracking-tight">Všechny řádky prodeje_papyra</h1>
      <p className="mt-2 text-sm text-secondary">
        Kliknutím na hlavičku sloupce se řadí celá tabulka v MotherDuck (vzestupně → sestupně → bez řazení).
      </p>
      <ProdejeTable
        rows={rows}
        columns={prodejePapyraColumns}
        sort={params.sort}
        dir={params.dir}
        page={params.page}
        pageSize={PAGE_SIZE}
        pageCount={Math.ceil(total / PAGE_SIZE)}
        total={total}
      />
    </main>
  );
}
