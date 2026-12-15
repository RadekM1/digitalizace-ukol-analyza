import { z } from "zod";
import { queryRows } from "../motherduck";

export const ctvrtletniVyvojSql = `SELECT ROK || ' ' || KVARTAL AS ctvrtleti,
  sum(TRZBY_CZK) AS trzby_celkem,
  coalesce(sum(TRZBY_CZK) FILTER (WHERE ODBER_SKUP = 'Nadnarodni retail'), 0) AS trzby_nadnarodni_retail,
  coalesce(sum(TRZBY_CZK) FILTER (WHERE REGION = 'export'), 0) AS trzby_export,
  coalesce(sum(TRZBY_CZK) FILTER (WHERE PS1_SKUPINA = 'V'), 0) AS trzby_skupina_v,
  coalesce(sum(TRZBY_CZK) FILTER (WHERE PS1_SKUPINA = 'O'), 0) AS trzby_skupina_o,
  count(DISTINCT ODBER_ID) FILTER (WHERE ODBER_SKUP = 'Nadnarodni retail')::INTEGER AS zakazniku_nadnarodni_retail
FROM prodeje_papyra_cisty
GROUP BY ROK, KVARTAL
ORDER BY ROK, KVARTAL`;

const ctvrtletiSchema = z.object({
  ctvrtleti: z.string(),
  trzby_celkem: z.number(),
  trzby_nadnarodni_retail: z.number(),
  trzby_export: z.number(),
  trzby_skupina_v: z.number(),
  trzby_skupina_o: z.number(),
  zakazniku_nadnarodni_retail: z.number().int(),
});

export const getCtvrtletniVyvoj = () => queryRows(ctvrtletniVyvojSql, ctvrtletiSchema);

export const konecNadnarodnihoRetailuSql = `SELECT strftime(DATUM, '%Y-%m') AS rok_mesic,
  sum(TRZBY_CZK) AS trzby,
  sum(MARZE) / sum(TRZBY_CZK) AS marze_pct,
  count(DISTINCT ODBER_ID)::INTEGER AS zakazniku
FROM prodeje_papyra_cisty
WHERE ODBER_SKUP = 'Nadnarodni retail' AND DATUM >= DATE '2021-07-01'
GROUP BY rok_mesic
ORDER BY rok_mesic`;

const mesicSchema = z.object({
  rok_mesic: z.string(),
  trzby: z.number(),
  marze_pct: z.number(),
  zakazniku: z.number().int(),
});

export const getKonecNadnarodnihoRetailu = () => queryRows(konecNadnarodnihoRetailuSql, mesicSchema);

export const predAPoSql = `WITH ctvrtleti AS (
  SELECT ROK, KVARTAL,
    CASE WHEN ROK = 2021 AND KVARTAL IN ('Q1', 'Q2', 'Q3') THEN 'pred'
         WHEN ROK > 2022 OR (ROK = 2022 AND KVARTAL <> 'Q1') THEN 'po' END AS obdobi,
    sum(TRZBY_CZK) AS trzby_celkem,
    coalesce(sum(TRZBY_CZK) FILTER (WHERE ODBER_SKUP = 'Nadnarodni retail'), 0) AS trzby_nadnarodni_retail,
    coalesce(sum(TRZBY_CZK) FILTER (WHERE REGION = 'export'), 0) AS trzby_export,
    coalesce(sum(TRZBY_CZK) FILTER (WHERE PS1_SKUPINA = 'V'), 0) AS trzby_skupina_v,
    coalesce(sum(TRZBY_CZK) FILTER (WHERE PS1_SKUPINA = 'O'), 0) AS trzby_skupina_o,
    sum(MARZE) / sum(TRZBY_CZK) AS marze_pct
  FROM prodeje_papyra_cisty
  GROUP BY ROK, KVARTAL
)
SELECT obdobi,
  count(*)::INTEGER AS ctvrtleti,
  avg(trzby_celkem) AS trzby_celkem,
  avg(trzby_nadnarodni_retail) AS trzby_nadnarodni_retail,
  avg(trzby_export) AS trzby_export,
  avg(trzby_skupina_v) AS trzby_skupina_v,
  avg(trzby_skupina_o) AS trzby_skupina_o,
  avg(marze_pct) AS marze_pct
FROM ctvrtleti
WHERE obdobi IS NOT NULL
GROUP BY obdobi
ORDER BY obdobi DESC`;

const obdobiSchema = z.object({
  obdobi: z.enum(["pred", "po"]),
  ctvrtleti: z.number().int(),
  trzby_celkem: z.number(),
  trzby_nadnarodni_retail: z.number(),
  trzby_export: z.number(),
  trzby_skupina_v: z.number(),
  trzby_skupina_o: z.number(),
  marze_pct: z.number(),
});

export const getPredAPo = () => queryRows(predAPoSql, obdobiSchema);

export const coKupovalNadnarodniRetailSql = `SELECT PS1_SKUPINA AS skupina,
  coalesce(sum(TRZBY_CZK) FILTER (WHERE ODBER_SKUP = 'Nadnarodni retail'), 0) / sum(TRZBY_CZK) AS podil_nadnarodniho_retailu,
  sum(MARZE) FILTER (WHERE ODBER_SKUP = 'Nadnarodni retail')
    / sum(TRZBY_CZK) FILTER (WHERE ODBER_SKUP = 'Nadnarodni retail') AS marze_nadnarodni_retail,
  coalesce(sum(TRZBY_CZK) FILTER (WHERE ODBER_SKUP = 'Nadnarodni retail'), 0) AS trzby_nadnarodni_retail
FROM prodeje_papyra_cisty
WHERE ROK = 2021 AND PS1_SKUPINA IN ('V', 'O', 'S', 'P')
GROUP BY PS1_SKUPINA
ORDER BY trzby_nadnarodni_retail DESC`;

const coKupovalSchema = z.object({
  skupina: z.string(),
  podil_nadnarodniho_retailu: z.number(),
  marze_nadnarodni_retail: z.number().nullable(),
  trzby_nadnarodni_retail: z.number(),
});

export const getCoKupovalNadnarodniRetail = () => queryRows(coKupovalNadnarodniRetailSql, coKupovalSchema);
