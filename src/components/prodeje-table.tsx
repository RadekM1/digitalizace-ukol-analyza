"use client";

import {
  createColumnHelper,
  rowSortingFeature,
  tableFeatures,
  useTable,
  type SortingState,
  type Updater,
} from "@tanstack/react-table";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useTransition } from "react";
import { formatDate, formatDecimal, formatInt } from "@/lib/format";
import type { ProdejePapyraRow } from "@/lib/prodeje-papyra-schema";

type ColumnKey = keyof ProdejePapyraRow;

const features = tableFeatures({ rowSortingFeature });
const columnHelper = createColumnHelper<typeof features, ProdejePapyraRow>();

const formatCell = (key: ColumnKey, value: ProdejePapyraRow[ColumnKey]) => {
  if (value instanceof Date) return formatDate(value);
  if (typeof value === "number") return key === "ROK" ? String(value) : formatDecimal(value);
  return value ?? "–";
};

const buildHref = (sorting: SortingState, page: number) => {
  const params = new URLSearchParams();
  if (sorting[0]) {
    params.set("sort", sorting[0].id);
    params.set("dir", sorting[0].desc ? "desc" : "asc");
  }
  params.set("page", String(page));
  return `/data?${params}`;
};

export function ProdejeTable({
  rows,
  columns: columnKeys,
  sort,
  dir,
  page,
  pageSize,
  pageCount,
  total,
}: {
  rows: ProdejePapyraRow[];
  columns: readonly ColumnKey[];
  sort?: ColumnKey;
  dir: "asc" | "desc";
  page: number;
  pageSize: number;
  pageCount: number;
  total: number;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const sorting: SortingState = sort ? [{ id: sort, desc: dir === "desc" }] : [];

  const columns = useMemo(
    () =>
      columnHelper.columns(
        columnKeys.map((key) =>
          columnHelper.accessor(key, {
            header: key,
            cell: (info) => formatCell(key, info.getValue()),
            sortDescFirst: false,
          }),
        ),
      ),
    [columnKeys],
  );

  const onSortingChange = (updater: Updater<SortingState>) => {
    const next = typeof updater === "function" ? updater(sorting) : updater;
    startTransition(() => router.push(buildHref(next, 1)));
  };

  const table = useTable({
    features,
    data: rows,
    columns,
    state: { sorting },
    onSortingChange,
    manualSorting: true,
  });

  const firstRow = (page - 1) * pageSize + 1;

  return (
    <div className="mt-6 flex flex-col gap-3">
      <Pagination sorting={sorting} page={page} pageCount={pageCount}>
        Řádky {formatInt(firstRow)}–{formatInt(firstRow + rows.length - 1)} z {formatInt(total)}
      </Pagination>
      <div
        className={`max-h-[70vh] overflow-auto rounded-lg border border-line bg-surface transition-opacity ${isPending ? "opacity-50" : ""}`}
      >
        <table className="w-full text-sm whitespace-nowrap tabular-nums">
          <thead className="sticky top-0 bg-subtle text-xs">
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  const sorted = header.column.getIsSorted();
                  return (
                    <th key={header.id} className="border-b border-line px-3 py-2 text-left font-medium">
                      <button
                        type="button"
                        onClick={header.column.getToggleSortingHandler()}
                        className="inline-flex items-center gap-1 hover:text-(--series-1)"
                      >
                        <table.FlexRender header={header} />
                        <span className="w-3 text-muted">{sorted === "asc" ? "▲" : sorted === "desc" ? "▼" : "↕"}</span>
                      </button>
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map((row) => (
              <tr key={row.id} className="border-b border-line last:border-0 hover:bg-subtle">
                {row.getAllCells().map((cell) => (
                  <td key={cell.id} className="px-3 py-1.5">
                    <table.FlexRender cell={cell} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Pagination({
  sorting,
  page,
  pageCount,
  children,
}: {
  sorting: SortingState;
  page: number;
  pageCount: number;
  children: React.ReactNode;
}) {
  const link = (label: string, target: number, disabled: boolean) =>
    disabled ? (
      <span className="rounded-md border border-line px-3 py-1 text-muted">{label}</span>
    ) : (
      <Link href={buildHref(sorting, target)} className="rounded-md border border-line px-3 py-1 hover:bg-subtle">
        {label}
      </Link>
    );
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      {link("« První", 1, page === 1)}
      {link("‹ Předchozí", page - 1, page === 1)}
      <span className="px-2 text-secondary">
        Strana {formatInt(page)} z {formatInt(pageCount)} · {children}
      </span>
      {link("Další ›", page + 1, page >= pageCount)}
      {link("Poslední »", pageCount, page >= pageCount)}
    </div>
  );
}
