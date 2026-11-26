import type { ReactNode } from "react";

export type Column<T> = {
  label: string;
  render: (row: T) => ReactNode;
  align?: "left" | "right";
};

export function DataTable<T>({
  rows,
  columns,
  rowKey,
  highlight,
  footer,
}: {
  rows: T[];
  columns: Column<T>[];
  rowKey: (row: T) => string | number;
  highlight?: (row: T) => boolean;
  footer?: ReactNode[];
}) {
  const alignClass = (column: Column<T>) => (column.align === "right" ? "text-right whitespace-nowrap" : "text-left");
  return (
    <div className="overflow-x-auto rounded-lg border border-line bg-surface">
      <table className="w-full text-sm tabular-nums">
        <thead className="border-b border-line text-xs text-muted">
          <tr>
            {columns.map((column) => (
              <th key={column.label} className={`px-3 py-2 font-medium ${alignClass(column)}`}>
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={rowKey(row)} className={`border-b border-line last:border-0 ${highlight?.(row) ? "bg-highlight" : ""}`}>
              {columns.map((column) => (
                <td key={column.label} className={`px-3 py-2 ${alignClass(column)}`}>
                  {column.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        {footer && (
          <tfoot className="border-t-2 border-line font-semibold">
            <tr>
              {footer.map((cell, index) => (
                <td key={index} className={`px-3 py-2 ${alignClass(columns[index])}`}>
                  {cell}
                </td>
              ))}
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}
