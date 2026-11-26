import { z } from "zod";
import { queryRows } from "./motherduck";
import { prodejePapyraRowSchema } from "./prodeje-papyra-schema";

export const PAGE_SIZE = 100;

export const prodejePapyraColumns = prodejePapyraRowSchema.keyof().options;

export const tableSearchParamsSchema = z.object({
  sort: prodejePapyraRowSchema.keyof().optional().catch(undefined),
  dir: z.enum(["asc", "desc"]).catch("asc"),
  page: z.coerce.number().int().min(1).catch(1),
});

export type TableSearchParams = z.infer<typeof tableSearchParamsSchema>;

export async function getProdejePapyraPage({ sort, dir, page }: TableSearchParams) {
  const orderBy = sort ? `"${sort}" ${dir.toUpperCase()}, rowid` : "rowid";
  const [rows, [{ pocet }]] = await Promise.all([
    queryRows(
      `SELECT * FROM prodeje_papyra ORDER BY ${orderBy} LIMIT ${PAGE_SIZE} OFFSET ${(page - 1) * PAGE_SIZE}`,
      prodejePapyraRowSchema,
    ),
    queryRows("SELECT count(*)::INTEGER AS pocet FROM prodeje_papyra", z.object({ pocet: z.number().int() })),
  ]);
  return { rows, total: pocet };
}
