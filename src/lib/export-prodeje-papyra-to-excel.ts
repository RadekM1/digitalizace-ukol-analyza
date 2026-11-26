import ExcelJS from "exceljs";
import { getMotherDuckConnection } from "./motherduck";
import { prodejePapyraRowSchema } from "./prodeje-papyra-schema";

const MAX_DATA_ROWS_PER_SHEET = 1_048_575;
const columns = prodejePapyraRowSchema.keyof().options;

export async function exportProdejePapyraToExcel(filePath: string) {
  const connection = await getMotherDuckConnection();
  const result = await connection.stream("SELECT * FROM prodeje_papyra");
  const workbook = new ExcelJS.stream.xlsx.WorkbookWriter({ filename: filePath, useStyles: true });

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
  connection.closeSync();
}
