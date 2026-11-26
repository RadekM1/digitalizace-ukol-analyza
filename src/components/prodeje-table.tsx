"use client";

import {
  columnFilteringFeature,
  createColumnHelper,
  functionalUpdate,
  rowSortingFeature,
  tableFeatures,
  useTable,
  type ColumnFiltersState,
  type SortingState,
  type Updater,
} from "@tanstack/react-table";
import { useVirtualizer } from "@tanstack/react-virtual";
import { Download } from "lucide-react";
import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { loadProdejePapyraRows } from "@/app/data/actions";
import { fill } from "@/lib/fill";
import { formatDate, formatDecimal, formatInt } from "@/lib/format";
import type { ColumnKey, ColumnKind, Filtr, TableQuery } from "@/lib/prodeje-papyra-table";
import type { ProdejePapyraRow } from "@/lib/prodeje-papyra-schema";
import type { Texts } from "@/lib/texts";

type TableTexts = Texts["data"]["tabulka"];
type Query = Omit<TableQuery, "offset">;

const ROW_HEIGHT = 32;
const features = tableFeatures({ rowSortingFeature, columnFilteringFeature });
const columnHelper = createColumnHelper<typeof features, ProdejePapyraRow>();

const formatCell = (key: ColumnKey, value: ProdejePapyraRow[ColumnKey]) => {
  if (value instanceof Date) return formatDate(value);
  if (typeof value === "string") return value;
  return key === "ROK" ? String(value) : formatDecimal(value);
};

const toQuery = (sorting: SortingState, columnFilters: ColumnFiltersState): Query => ({
  sort: sorting[0]?.id as ColumnKey | undefined,
  dir: sorting[0]?.desc ? "desc" : "asc",
  filtry: columnFilters.map(({ id, value }) => ({ id: id as ColumnKey, value: value as Filtr })),
});

const mergeFiltr = (patch: Filtr) => (old: Filtr | undefined) => {
  const next = { ...old, ...patch };
  return Object.values(next).some(Boolean) ? next : undefined;
};

const excelClass = "inline-flex items-center gap-1.5 rounded-md border border-line px-3 py-1";

const inputClass =
  "h-7 w-full min-w-0 rounded-md border border-line bg-surface px-1.5 text-xs font-normal outline-none scheme-light-dark focus-visible:border-(--series-1)";

export function ProdejeTable({
  initialRows,
  initialTotal,
  columns: columnKeys,
  columnKinds,
  maxExportRows,
  texts,
}: {
  initialRows: ProdejePapyraRow[];
  initialTotal: number;
  columns: readonly ColumnKey[];
  columnKinds: Record<ColumnKey, ColumnKind>;
  maxExportRows: number;
  texts: TableTexts;
}) {
  const [rows, setRows] = useState(initialRows);
  const [total, setTotal] = useState(initialTotal);
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const requestRef = useRef(0);
  const loadedQuery = useRef<Query>(toQuery([], []));

  const columns = useMemo(
    () =>
      columnHelper.columns(
        columnKeys.map((key) =>
          columnHelper.accessor(key, {
            header: texts.sloupce[key],
            cell: (info) => formatCell(key, info.getValue()),
            sortDescFirst: false,
          }),
        ),
      ),
    [columnKeys, texts],
  );

  const widths = useMemo(
    () =>
      columnKeys.map((key) => {
        const header = texts.sloupce[key].length * 8 + 44;
        const data = Math.max(...initialRows.map((row) => formatCell(key, row[key]).length)) * 8.5 + 24;
        const min = columnKinds[key] === "date" ? 150 : columnKinds[key] === "number" ? 110 : 100;
        return Math.min(320, Math.max(min, header, data));
      }),
    [columnKeys, columnKinds, initialRows, texts],
  );

  const table = useTable({
    features,
    data: rows,
    columns,
    state: { sorting, columnFilters },
    onSortingChange: (updater: Updater<SortingState>) => setSorting((old) => functionalUpdate(updater, old)),
    onColumnFiltersChange: (updater: Updater<ColumnFiltersState>) => setColumnFilters((old) => functionalUpdate(updater, old)),
    manualSorting: true,
    manualFiltering: true,
  });

  const load = async (query: Query, offset: number) => {
    const request = ++requestRef.current;
    setLoading(true);
    try {
      const result = await loadProdejePapyraRows({ ...query, offset });
      if (request !== requestRef.current) return;
      loadedQuery.current = query;
      setTotal(result.total);
      setRows((current) => (offset === 0 ? result.rows : [...current, ...result.rows]));
      if (offset === 0) scrollRef.current?.scrollTo({ top: 0 });
    } finally {
      if (request === requestRef.current) setLoading(false);
    }
  };

  const query = toQuery(sorting, columnFilters);
  const queryKey = JSON.stringify(query);
  const reload = useEffectEvent(() => load(query, 0));

  useEffect(() => {
    if (queryKey === JSON.stringify(loadedQuery.current)) return;
    const timeout = setTimeout(reload, 300);
    return () => clearTimeout(timeout);
  }, [queryKey]);

  const loadMore = () => {
    if (!loading && rows.length < total) load(loadedQuery.current, rows.length);
  };

  const tableRows = table.getRowModel().rows;
  const virtualizer = useVirtualizer({
    count: tableRows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 15,
  });
  const virtualItems = virtualizer.getVirtualItems();
  const paddingTop = virtualItems[0]?.start ?? 0;
  const paddingBottom = virtualizer.getTotalSize() - (virtualItems.at(-1)?.end ?? 0);

  return (
    <div className="mt-6 flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-4 text-sm text-secondary">
        <span>{fill(texts.pocet, { nacteno: formatInt(rows.length), celkem: formatInt(total) })}</span>
        {loading && <span className="text-muted">{texts.nacitam}</span>}
        {columnFilters.length > 0 && (
          <button
            type="button"
            onClick={() => table.resetColumnFilters()}
            className="rounded-md border border-line px-3 py-1 hover:bg-subtle"
          >
            {texts.zrusitFiltry}
          </button>
        )}
        <div className="ml-auto flex flex-wrap items-center gap-3">
          {total > maxExportRows ? (
            <>
              <span className="text-muted">{fill(texts.excelLimit, { limit: formatInt(maxExportRows) })}</span>
              <button type="button" disabled className={`${excelClass} cursor-not-allowed opacity-50`}>
                <Download className="size-4" />
                {fill(texts.excel, { pocet: formatInt(total) })}
              </button>
            </>
          ) : (
            <a href={`/data/export?q=${encodeURIComponent(queryKey)}`} download className={`${excelClass} hover:bg-subtle`}>
              <Download className="size-4" />
              {fill(texts.excel, { pocet: formatInt(total) })}
            </a>
          )}
        </div>
      </div>
      <div
        ref={scrollRef}
        onScroll={(event) => {
          const element = event.currentTarget;
          if (element.scrollHeight - element.scrollTop - element.clientHeight < 20 * ROW_HEIGHT) loadMore();
        }}
        className="max-h-[70vh] overflow-auto rounded-lg border border-line bg-surface"
      >
        <table
          className="table-fixed border-separate border-spacing-0 text-sm whitespace-nowrap tabular-nums"
          style={{ width: widths.reduce((sum, width) => sum + width, 0) }}
        >
          <colgroup>
            {widths.map((width, index) => (
              <col key={columnKeys[index]} style={{ width }} />
            ))}
          </colgroup>
          <thead className="sticky top-0 z-10 bg-subtle text-xs">
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  const sorted = header.column.getIsSorted();
                  return (
                    <th key={header.id} className="px-3 pt-2 pb-1 text-left font-medium">
                      <button
                        type="button"
                        onClick={header.column.getToggleSortingHandler()}
                        className="inline-flex max-w-full items-center gap-1 hover:text-(--series-1)"
                      >
                        <span className="truncate">
                          <table.FlexRender header={header} />
                        </span>
                        <span className="w-3 text-muted">{sorted === "asc" ? "▲" : sorted === "desc" ? "▼" : "↕"}</span>
                      </button>
                    </th>
                  );
                })}
              </tr>
            ))}
            <tr>
              {table.getHeaderGroups()[0].headers.map((header) => {
                const key = header.column.id as ColumnKey;
                const kind = columnKinds[key];
                const filtr = (header.column.getFilterValue() as Filtr | undefined) ?? {};
                const popis = (mez: string) => fill(texts.popisFiltru, { sloupec: texts.sloupce[key], mez });
                return (
                  <th key={header.id} className="border-b border-line px-2 pb-2 align-top font-normal">
                    {kind === "text" ? (
                      <input
                        type="search"
                        value={filtr.obsahuje ?? ""}
                        placeholder={texts.obsahuje}
                        aria-label={popis(texts.obsahuje)}
                        onChange={(event) => header.column.setFilterValue(mergeFiltr({ obsahuje: event.target.value }))}
                        className={inputClass}
                      />
                    ) : (
                      <div className="flex flex-col gap-1">
                        {(["od", "do"] as const).map((mez) => (
                          <input
                            key={mez}
                            type={kind === "date" ? "date" : "number"}
                            step="any"
                            value={filtr[mez] ?? ""}
                            placeholder={texts[mez]}
                            aria-label={popis(texts[mez])}
                            onChange={(event) => header.column.setFilterValue(mergeFiltr({ [mez]: event.target.value }))}
                            className={inputClass}
                          />
                        ))}
                      </div>
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {paddingTop > 0 && <tr style={{ height: paddingTop }} />}
            {virtualItems.map((item) => {
              const row = tableRows[item.index];
              return (
                <tr key={row.id} className="hover:bg-subtle" style={{ height: ROW_HEIGHT }}>
                  {row.getAllCells().map((cell) => (
                    <td
                      key={cell.id}
                      title={formatCell(cell.column.id as ColumnKey, cell.getValue() as ProdejePapyraRow[ColumnKey])}
                      className="truncate border-b border-line px-3"
                    >
                      <table.FlexRender cell={cell} />
                    </td>
                  ))}
                </tr>
              );
            })}
            {paddingBottom > 0 && <tr style={{ height: paddingBottom }} />}
            {total === 0 && !loading && (
              <tr>
                <td colSpan={columnKeys.length} className="px-3 py-6 text-secondary">
                  {texts.zadneRadky}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
