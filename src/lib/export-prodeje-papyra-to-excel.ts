import { once } from "node:events";
import { createWriteStream } from "node:fs";
import { PassThrough, type Writable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { ZipArchive } from "archiver";
import { getMotherDuckConnection } from "./motherduck";
import { prodejePapyraRowSchema, type ProdejePapyraRow } from "./prodeje-papyra-schema";
import { prodejePapyraSql, type ExportQuery } from "./prodeje-papyra-table";

const MAX_DATA_ROWS_PER_SHEET = 1_048_575;
const MS_PER_DAY = 86_400_000;
const EXCEL_EPOCH_OFFSET_DAYS = 25_569;

const columns = prodejePapyraRowSchema.keyof().options;
const columnLetters = columns.map(
  (_, index) => (index >= 26 ? String.fromCharCode(64 + Math.floor(index / 26)) : "") + String.fromCharCode(65 + (index % 26)),
);

const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const MAIN = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const RELATIONSHIPS = "http://schemas.openxmlformats.org/package/2006/relationships";
const DOCUMENT_RELATIONSHIPS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const CONTENT_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml";

const xmlEscapes: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;" };
const escapeXml = (text: string) => text.replace(/[&<>\x00-\x08\x0B\x0C\x0E-\x1F]/g, (char) => xmlEscapes[char] ?? "");
const textCell = (ref: string, text: string) =>
  `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${escapeXml(text)}</t></is></c>`;

const sheetStart = `${XML}<worksheet xmlns="${MAIN}"><sheetData><row r="1">${columns
  .map((key, index) => textCell(`${columnLetters[index]}1`, key))
  .join("")}</row>`;
const sheetEnd = "</sheetData></worksheet>";

function rowXml(rowNumber: number, row: ProdejePapyraRow) {
  let xml = `<row r="${rowNumber}">`;
  columns.forEach((key, index) => {
    const value = row[key];
    const ref = `${columnLetters[index]}${rowNumber}`;
    if (value === null) return;
    if (value instanceof Date) xml += `<c r="${ref}" s="1"><v>${value.getTime() / MS_PER_DAY + EXCEL_EPOCH_OFFSET_DAYS}</v></c>`;
    else if (typeof value === "number") xml += `<c r="${ref}"><v>${value}</v></c>`;
    else xml += textCell(ref, value);
  });
  return `${xml}</row>`;
}

const stylesXml = `${XML}<styleSheet xmlns="${MAIN}"><numFmts count="1"><numFmt numFmtId="164" formatCode="d.m.yyyy"/></numFmts><fonts count="1"><font><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;

function packageParts(sheetCount: number) {
  const sheets = Array.from({ length: sheetCount }, (_, index) => index + 1);
  return {
    "[Content_Types].xml": `${XML}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${CONTENT_TYPE}.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${CONTENT_TYPE}.styles+xml"/>${sheets
      .map((n) => `<Override PartName="/xl/worksheets/sheet${n}.xml" ContentType="${CONTENT_TYPE}.worksheet+xml"/>`)
      .join("")}</Types>`,
    "_rels/.rels": `${XML}<Relationships xmlns="${RELATIONSHIPS}"><Relationship Id="rId1" Type="${DOCUMENT_RELATIONSHIPS}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    "xl/workbook.xml": `${XML}<workbook xmlns="${MAIN}" xmlns:r="${DOCUMENT_RELATIONSHIPS}"><sheets>${sheets
      .map((n) => `<sheet name="prodeje_papyra_${n}" sheetId="${n}" r:id="rId${n}"/>`)
      .join("")}</sheets></workbook>`,
    "xl/_rels/workbook.xml.rels": `${XML}<Relationships xmlns="${RELATIONSHIPS}">${sheets
      .map((n) => `<Relationship Id="rId${n}" Type="${DOCUMENT_RELATIONSHIPS}/worksheet" Target="worksheets/sheet${n}.xml"/>`)
      .join("")}<Relationship Id="rId${sheetCount + 1}" Type="${DOCUMENT_RELATIONSHIPS}/styles" Target="styles.xml"/></Relationships>`,
    "xl/styles.xml": stylesXml,
  };
}

export async function exportProdejePapyraToExcel(
  target: string | Writable,
  { query = { dir: "asc", filtry: [] }, signal }: { query?: ExportQuery; signal?: AbortSignal } = {},
) {
  const { select, values } = prodejePapyraSql(query);
  const connection = await getMotherDuckConnection();
  const archive = new ZipArchive({ zlib: { level: 6 } });
  const done = pipeline(archive, typeof target === "string" ? createWriteStream(target) : target);
  done.catch(() => {});

  let sheetCount = 0;
  const openSheet = () => {
    const sheet = new PassThrough();
    archive.append(sheet, { name: `xl/worksheets/sheet${++sheetCount}.xml` });
    sheet.write(sheetStart);
    return sheet;
  };

  try {
    const result = await connection.stream(select, values);
    let sheet = openSheet();
    let rowNumber = 1;
    for await (const chunk of result.yieldRowObjectJs()) {
      signal?.throwIfAborted();
      let xml = "";
      for (const rawRow of chunk) {
        if (rowNumber > MAX_DATA_ROWS_PER_SHEET) {
          sheet.end(xml + sheetEnd);
          sheet = openSheet();
          xml = "";
          rowNumber = 1;
        }
        xml += rowXml(++rowNumber, prodejePapyraRowSchema.parse(rawRow));
      }
      if (!sheet.write(xml)) await Promise.race([once(sheet, "drain", { signal }), done]);
    }
    sheet.end(sheetEnd);
    for (const [name, content] of Object.entries(packageParts(sheetCount))) archive.append(content, { name });
    await archive.finalize();
    await done;
  } catch (error) {
    archive.abort();
    throw error;
  } finally {
    connection.closeSync();
  }
}
