import type { Writable } from "node:stream";
import ExcelJS from "exceljs";
import { getMotherDuckConnection } from "./motherduck";
import { prodejePapyraRowSchema } from "./prodeje-papyra-schema";
import { prodejePapyraSql, type ExportQuery } from "./prodeje-papyra-table";

const MAX_DATA_ROWS_PER_SHEET = 1_048_575;
const columns = prodejePapyraRowSchema.keyof().options;

export async function exportProdejePapyraToExcel(
  target: string | Writable,
  { query = { dir: "asc", filtry: [] }, signal }: { query?: ExportQuery; signal?: AbortSignal } = {},
) {
  const { select, values } = prodejePapyraSql(query);
  const connection = await getMotherDuckConnection();
  try {
    const result = await connection.stream(select, values);
    const workbook = new ExcelJS.stream.xlsx.WorkbookWriter({
      ...(typeof target === "string" ? { filename: target } : { stream: target }),
      useStyles: true,
    });

    let sheetCount = 0;
    const addSheet = () => {
      const sheet = workbook.addWorksheet(`prodeje_papyra_${++sheetCount}`);
      sheet.columns = columns.map((key) => ({ header: key, key }));
      sheet.getColumn("DATUM").numFmt = "d.m.yyyy";
      return sheet;
    };

    let worksheet = addSheet();
    let rowsInSheet = 0;

    for await (const chunk of result.yieldRowObjectJs()) {
      signal?.throwIfAborted();
      for (const rawRow of chunk) {
        if (rowsInSheet === MAX_DATA_ROWS_PER_SHEET) {
          worksheet.commit();
          worksheet = addSheet();
          rowsInSheet = 0;
        }
        worksheet.addRow(prodejePapyraRowSchema.parse(rawRow)).commit();
        rowsInSheet++;
      }
    }

    worksheet.commit();
    await workbook.commit();
  } finally {
    connection.closeSync();
  }
}
