import { PassThrough, Readable } from "node:stream";
import type { NextRequest } from "next/server";
import { auth } from "@/auth";
import { exportProdejePapyraToExcel } from "@/lib/export-prodeje-papyra-to-excel";
import { formatInt } from "@/lib/format";
import { countProdejePapyraRows, exportQuerySchema, MAX_EXPORT_ROWS } from "@/lib/prodeje-papyra-table";
import { fill, texts } from "@/lib/texts";

export async function GET(request: NextRequest) {
  if (!(await auth())) return new Response(null, { status: 401 });
  const filtr = request.nextUrl.searchParams.get("q");
  const query = exportQuerySchema.parse(filtr ? JSON.parse(filtr) : { dir: "asc", filtry: [] });
  if ((await countProdejePapyraRows(query)) > MAX_EXPORT_ROWS) {
    return new Response(fill(texts.data.tabulka.excelLimit, { limit: formatInt(MAX_EXPORT_ROWS) }), {
      status: 400,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
  const stream = new PassThrough();
  exportProdejePapyraToExcel(stream, { query, signal: request.signal }).catch((error) => stream.destroy(error));
  return new Response(Readable.toWeb(stream) as ReadableStream, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${texts.data.tabulka.excelSoubor}"`,
    },
  });
}
