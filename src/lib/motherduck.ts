import { DuckDBInstance, type DuckDBValue } from "@duckdb/node-api";
import { z } from "zod";

const envSchema = z.object({
  motherduck_string: z.string().min(1),
  motherduck_token: z.string().min(1),
});

export async function getMotherDuckConnection() {
  const env = envSchema.parse(process.env);
  const instance = await DuckDBInstance.fromCache(env.motherduck_string, {
    motherduck_token: env.motherduck_token,
  });
  return instance.connect();
}

export async function queryRows<T extends z.ZodType>(sql: string, rowSchema: T, values?: DuckDBValue[]) {
  const connection = await getMotherDuckConnection();
  try {
    const reader = await connection.runAndReadAll(sql, values);
    return z.array(rowSchema).parse(reader.getRowObjectsJS());
  } finally {
    connection.closeSync();
  }
}
