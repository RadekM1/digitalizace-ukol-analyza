import { PassThrough, Readable } from "node:stream";
import type { NextRequest } from "next/server";
import { auth } from "@/auth";
import { exportProdejePapyraToExcel } from "@/lib/export-prodeje-papyra-to-excel";
import { exportQuerySchema } from "@/lib/prodeje-papyra-table";
import { texts } from "@/lib/texts";

export async function GET(request: NextRequest) {
  if (!(await auth())) return new Response(null, { status: 401 });
  const filtr = request.nextUrl.searchParams.get("q");
  const query = exportQuerySchema.parse(filtr ? JSON.parse(filtr) : { dir: "asc", filtry: [] });
  const stream = new PassThrough();
  exportProdejePapyraToExcel(stream, { query, signal: request.signal }).catch((error) => stream.destroy(error));
  return new Response(Readable.toWeb(stream) as ReadableStream, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filtr ? texts.data.tabulka.souborFiltr : texts.data.tabulka.souborVse}"`,
    },
  });
}
