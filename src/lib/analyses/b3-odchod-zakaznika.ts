import { z } from "zod";
import { queryRows } from "../motherduck";

export const dopadOdchoduSql = `WITH zakaznik AS (
  SELECT ODBER_ID,
    any_value(ODBER_NAZEV) AS nazev,
    any_value(ODBER_SKUP) AS skupina,
    sum(TRZBY_CZK) FILTER (WHERE ROK = 2026) AS trzby_2026,
    sum(MARZE) FILTER (WHERE ROK = 2026) AS marze_2026,
    sum(OPN_CZK) FILTER (WHERE ROK = 2026) AS opn_2026,
    coalesce(sum(MARZE) FILTER (WHERE ROK = 2024), 0) AS marze_2024,
    coalesce(sum(MARZE) FILTER (WHERE ROK = 2025), 0) AS marze_2025
  FROM prodeje_papyra_cisty
  GROUP BY ODBER_ID
)
SELECT nazev, skupina, trzby_2026, marze_2026,
  marze_2026 / trzby_2026 AS marze_pct,
  opn_2026 / trzby_2026 AS opn_pct,
  marze_2026 / sum(marze_2026) OVER () AS podil_na_marzi_firmy,
  trzby_2026 / sum(trzby_2026) OVER () AS podil_na_trzbach_firmy,
  (rank() OVER (ORDER BY trzby_2026 DESC))::INTEGER AS poradi_dle_trzeb,
  marze_2024, marze_2025
FROM zakaznik
WHERE trzby_2026 IS NOT NULL
ORDER BY marze_2026 DESC
LIMIT 10`;

const dopadOdchoduSchema = z.object({
  nazev: z.string(),
  skupina: z.string(),
  trzby_2026: z.number(),
  marze_2026: z.number(),
  marze_pct: z.number(),
  opn_pct: z.number(),
  podil_na_marzi_firmy: z.number(),
  podil_na_trzbach_firmy: z.number(),
  poradi_dle_trzeb: z.number().int(),
  marze_2024: z.number(),
  marze_2025: z.number(),
});

export const getDopadOdchodu = () => queryRows(dopadOdchoduSql, dopadOdchoduSchema);

export const vyvojOpnTopZakaznikuSql = `WITH top3 AS (
  SELECT ODBER_ID
  FROM prodeje_papyra_cisty
  WHERE ROK = 2026
  GROUP BY ODBER_ID
  ORDER BY sum(MARZE) DESC
  LIMIT 3
)
SELECT any_value(ODBER_NAZEV) AS nazev, ROK AS rok,
  sum(TRZBY_CZK) AS trzby, sum(MARZE) AS marze,
  sum(MARZE) / sum(TRZBY_CZK) AS marze_pct,
  sum(OPN_CZK) / sum(TRZBY_CZK) AS opn_pct
FROM prodeje_papyra_cisty
WHERE ODBER_ID IN (SELECT ODBER_ID FROM top3) AND ROK >= 2024
GROUP BY ODBER_ID, ROK
ORDER BY ODBER_ID, ROK`;

const vyvojOpnTopZakaznikuSchema = z.object({
  nazev: z.string(),
  rok: z.number().int(),
  trzby: z.number(),
  marze: z.number(),
  marze_pct: z.number(),
  opn_pct: z.number(),
});

export const getVyvojOpnTopZakazniku = () => queryRows(vyvojOpnTopZakaznikuSql, vyvojOpnTopZakaznikuSchema);

export const pribuzneNazvySql = `WITH nejvetsi AS (
  SELECT split_part(any_value(ODBER_NAZEV), ' ', 1) AS prvni_slovo
  FROM prodeje_papyra_cisty
  WHERE ROK = 2026
  GROUP BY ODBER_ID
  ORDER BY sum(MARZE) DESC
  LIMIT 1
)
SELECT ODBER_NAZEV AS nazev, any_value(ODBER_SKUP) AS skupina,
  min(DATUM) AS prvni_nakup, max(DATUM) AS posledni_nakup,
  sum(TRZBY_CZK) AS trzby_celkem
FROM prodeje_papyra_cisty
WHERE split_part(ODBER_NAZEV, ' ', 1) = (SELECT prvni_slovo FROM nejvetsi)
GROUP BY ODBER_NAZEV
ORDER BY trzby_celkem DESC`;

const pribuzneNazvySchema = z.object({
  nazev: z.string(),
  skupina: z.string(),
  prvni_nakup: z.date(),
  posledni_nakup: z.date(),
  trzby_celkem: z.number(),
});

export const getPribuzneNazvy = () => queryRows(pribuzneNazvySql, pribuzneNazvySchema);
