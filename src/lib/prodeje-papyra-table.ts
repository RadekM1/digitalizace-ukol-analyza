import { z } from "zod";
import { queryRows } from "./motherduck";
import { prodejePapyraRowSchema } from "./prodeje-papyra-schema";

const BATCH_SIZE = 200;

const columnKeySchema = prodejePapyraRowSchema.keyof();
export const prodejePapyraColumns = columnKeySchema.options;
export type ColumnKey = (typeof prodejePapyraColumns)[number];
export type ColumnKind = "text" | "number" | "date";

const kindOf = (schema: z.ZodType): ColumnKind =>
  schema instanceof z.ZodNullable
    ? kindOf(schema.unwrap() as z.ZodType)
    : schema instanceof z.ZodNumber
      ? "number"
      : schema instanceof z.ZodDate
        ? "date"
        : "text";

export const columnKinds = Object.fromEntries(
  prodejePapyraColumns.map((key) => [key, kindOf(prodejePapyraRowSchema.shape[key])]),
) as Record<ColumnKey, ColumnKind>;

const filtrSchema = z.object({
  obsahuje: z.string().max(200).optional(),
  od: z.string().max(40).optional(),
  do: z.string().max(40).optional(),
});

export type Filtr = z.infer<typeof filtrSchema>;

export const tableQuerySchema = z.object({
  sort: columnKeySchema.optional(),
  dir: z.enum(["asc", "desc"]),
  filtry: z.array(z.object({ id: columnKeySchema, value: filtrSchema })).max(prodejePapyraColumns.length),
  offset: z.number().int().min(0),
});

export type TableQuery = z.infer<typeof tableQuerySchema>;

export const MAX_EXPORT_ROWS = 300_000;

export const exportQuerySchema = tableQuerySchema.omit({ offset: true });

export type ExportQuery = z.infer<typeof exportQuerySchema>;

function whereClause(filtry: TableQuery["filtry"]) {
  const conditions: string[] = [];
  const values: (string | number)[] = [];
  for (const { id, value } of filtry) {
    const column = `"${id}"`;
    const kind = columnKinds[id];
    if (kind === "text") {
      if (value.obsahuje) {
        conditions.push(`contains(lower(${column}::VARCHAR), lower(?))`);
        values.push(value.obsahuje);
      }
      continue;
    }
    const parse = (input: string) => (kind === "number" ? z.coerce.number().parse(input) : z.iso.date().parse(input));
    const [left, right] = kind === "date" ? [`${column}::DATE`, "?::DATE"] : [column, "?"];
    if (value.od) {
      conditions.push(`${left} >= ${right}`);
      values.push(parse(value.od));
    }
    if (value.do) {
      conditions.push(`${left} <= ${right}`);
      values.push(parse(value.do));
    }
  }
  return { where: conditions.length ? `WHERE ${conditions.join(" AND ")}` : "", values };
}

export function prodejePapyraSql({ sort, dir, filtry }: ExportQuery) {
  const { where, values } = whereClause(filtry);
  const orderBy = sort ? `"${sort}" ${dir.toUpperCase()}, rowid` : "rowid";
  return {
    select: `SELECT * FROM prodeje_papyra ${where} ORDER BY ${orderBy}`,
    count: `SELECT count(*)::INTEGER AS pocet FROM prodeje_papyra ${where}`,
    values,
  };
}

export async function countProdejePapyraRows(query: ExportQuery) {
  const { count, values } = prodejePapyraSql(query);
  const [{ pocet }] = await queryRows(count, z.object({ pocet: z.number().int() }), values);
  return pocet;
}

export async function getProdejePapyraRows({ offset, ...query }: TableQuery) {
  const { select, values } = prodejePapyraSql(query);
  const [rows, total] = await Promise.all([
    queryRows(`${select} LIMIT ${BATCH_SIZE} OFFSET ${offset}`, prodejePapyraRowSchema, values),
    countProdejePapyraRows(query),
  ]);
  return { rows, total };
}
