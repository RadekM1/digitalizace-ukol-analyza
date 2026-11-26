"use server";

import { auth } from "@/auth";
import { getProdejePapyraRows, tableQuerySchema, type TableQuery } from "@/lib/prodeje-papyra-table";

export async function loadProdejePapyraRows(query: TableQuery) {
  if (!(await auth())) throw new Error("Unauthorized");
  return getProdejePapyraRows(tableQuerySchema.parse(query));
}
