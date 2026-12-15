import { z } from "zod";
import { queryRows } from "../motherduck";

export const rozkladMarzeSql = `WITH skupina_rok AS (
  SELECT CASE WHEN PS1_SKUPINA = '' THEN '(bez skupiny)' ELSE PS1_SKUPINA END AS skupina,
    ROK, sum(TRZBY_CZK) AS trzby, sum(MARZE) AS marze
  FROM prodeje_papyra_cisty
  WHERE ROK IN (2021, 2026)
  GROUP BY ALL
), polozky AS (
  SELECT CASE WHEN PS1_SKUPINA = '' THEN '(bez skupiny)' ELSE PS1_SKUPINA END AS skupina,
    POLOZKA_NAZEV, sum(TRZBY_CZK) AS trzby
  FROM prodeje_papyra_cisty
  GROUP BY ALL
), marze_firmy AS (
  SELECT avg(marze_roku) AS prumerna_marze
  FROM (SELECT ROK, sum(marze) / sum(trzby) AS marze_roku FROM skupina_rok GROUP BY ROK)
), skupiny AS (
  SELECT skupina,
    coalesce(sum(trzby) FILTER (WHERE ROK = 2021), 0) / (SELECT sum(trzby) FROM skupina_rok WHERE ROK = 2021) AS podil_2021,
    coalesce(sum(trzby) FILTER (WHERE ROK = 2026), 0) / (SELECT sum(trzby) FROM skupina_rok WHERE ROK = 2026) AS podil_2026,
    sum(marze) FILTER (WHERE ROK = 2021) / sum(trzby) FILTER (WHERE ROK = 2021) AS marze_2021,
    sum(marze) FILTER (WHERE ROK = 2026) / sum(trzby) FILTER (WHERE ROK = 2026) AS marze_2026
  FROM skupina_rok
  GROUP BY skupina
)
SELECT s.skupina,
  (SELECT arg_max(POLOZKA_NAZEV, trzby) FROM polozky p WHERE p.skupina = s.skupina) AS nejprodavanejsi_polozka,
  s.podil_2021, s.podil_2026, s.marze_2021, s.marze_2026,
  (s.podil_2021 + s.podil_2026) / 2
    * (coalesce(s.marze_2026, s.marze_2021) - coalesce(s.marze_2021, s.marze_2026)) AS efekt_marze,
  ((coalesce(s.marze_2021, s.marze_2026) + coalesce(s.marze_2026, s.marze_2021)) / 2 - m.prumerna_marze)
    * (s.podil_2026 - s.podil_2021) AS efekt_mixu
FROM skupiny s, marze_firmy m
ORDER BY s.podil_2021 + s.podil_2026 DESC`;

const rozkladMarzeSchema = z.object({
  skupina: z.string(),
  nejprodavanejsi_polozka: z.string(),
  podil_2021: z.number(),
  podil_2026: z.number(),
  marze_2021: z.number().nullable(),
  marze_2026: z.number().nullable(),
  efekt_marze: z.number(),
  efekt_mixu: z.number(),
});

export const getRozkladMarze = () => queryRows(rozkladMarzeSql, rozkladMarzeSchema);

export const celkovaMarzeSql = `SELECT ROK AS rok, sum(MARZE) / sum(TRZBY_CZK) AS marze_pct
FROM prodeje_papyra_cisty
WHERE ROK IN (2021, 2026)
GROUP BY ROK
ORDER BY ROK`;

const celkovaMarzeSchema = z.object({ rok: z.number().int(), marze_pct: z.number() });

export const getCelkovaMarze = () => queryRows(celkovaMarzeSql, celkovaMarzeSchema);

export const marzeSkupinyOSql = `SELECT ROK AS rok,
  sum(MARZE) / sum(TRZBY_CZK) AS marze_celkem,
  sum(MARZE) FILTER (WHERE ODBER_SKUP = 'Nadnarodni retail')
    / sum(TRZBY_CZK) FILTER (WHERE ODBER_SKUP = 'Nadnarodni retail') AS marze_nadnarodni_retail,
  sum(MARZE) FILTER (WHERE ODBER_SKUP <> 'Nadnarodni retail')
    / sum(TRZBY_CZK) FILTER (WHERE ODBER_SKUP <> 'Nadnarodni retail') AS marze_ostatni_zakaznici
FROM prodeje_papyra_cisty
WHERE PS1_SKUPINA = 'O' AND ROK IN (2021, 2026)
GROUP BY ROK
ORDER BY ROK`;

const marzeSkupinyOSchema = z.object({
  rok: z.number().int(),
  marze_celkem: z.number(),
  marze_nadnarodni_retail: z.number().nullable(),
  marze_ostatni_zakaznici: z.number(),
});

export const getMarzeSkupinyO = () => queryRows(marzeSkupinyOSql, marzeSkupinyOSchema);
