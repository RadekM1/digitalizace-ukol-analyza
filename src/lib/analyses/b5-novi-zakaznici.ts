import { z } from "zod";
import { queryRows } from "../motherduck";

const zakaznikRokCte = `zakaznik_rok AS (
  SELECT ODBER_ID, ROK, any_value(ODBER_NAZEV) AS nazev,
    sum(TRZBY_CZK) AS trzby, sum(MARZE) AS marze,
    count(DISTINCT FAKTURA) FILTER (WHERE FAKTURA LIKE 'FA%') AS faktur
  FROM prodeje_papyra
  GROUP BY ODBER_ID, ROK
), zakaznik AS (
  SELECT ODBER_ID, min(ROK) AS prvni_rok,
    bool_or(ROK = 2025 AND trzby > 0) AS aktivni_2025,
    bool_or(ROK = 2026 AND trzby > 0) AS aktivni_2026
  FROM zakaznik_rok
  GROUP BY ODBER_ID
)`;

export const srovnaniSkupinSql = `WITH ${zakaznikRokCte}, skupiny AS (
  SELECT 1 AS poradi, 'Dlouholetí (od 2021), aktivní 2026' AS skupina, 2026 AS rok, ODBER_ID FROM zakaznik WHERE prvni_rok = 2021 AND aktivni_2026
  UNION ALL SELECT 2, 'Noví = první nákup v roce 2026', 2026, ODBER_ID FROM zakaznik WHERE prvni_rok = 2026
  UNION ALL SELECT 3, 'Noví = první nákup 2022–2026, aktivní 2026', 2026, ODBER_ID FROM zakaznik WHERE prvni_rok >= 2022 AND aktivni_2026
  UNION ALL SELECT 4, 'Odešlí po 2025 (hodnoty za rok 2025)', 2025, ODBER_ID FROM zakaznik WHERE aktivni_2025 AND NOT aktivni_2026
)
SELECT s.skupina,
  count(*)::INTEGER AS pocet,
  sum(zr.trzby) AS trzby,
  sum(zr.marze) / sum(zr.trzby) AS marze_pct,
  median(zr.faktur) AS median_faktur,
  median(zr.trzby) AS median_trzeb
FROM skupiny s
JOIN zakaznik_rok zr ON zr.ODBER_ID = s.ODBER_ID AND zr.ROK = s.rok
GROUP BY s.poradi, s.skupina
ORDER BY s.poradi`;

const srovnaniSkupinSchema = z.object({
  skupina: z.string(),
  pocet: z.number().int(),
  trzby: z.number(),
  marze_pct: z.number(),
  median_faktur: z.number(),
  median_trzeb: z.number(),
});

export const getSrovnaniSkupin = () => queryRows(srovnaniSkupinSql, srovnaniSkupinSchema);

export const kohortySql = `WITH ${zakaznikRokCte}
SELECT z.prvni_rok,
  count(*)::INTEGER AS zakazniku,
  count(*) FILTER (WHERE z.aktivni_2026)::INTEGER AS aktivnich_2026,
  coalesce(sum(zr.trzby), 0) AS trzby_2026
FROM zakaznik z
LEFT JOIN zakaznik_rok zr ON zr.ODBER_ID = z.ODBER_ID AND zr.ROK = 2026
GROUP BY z.prvni_rok
ORDER BY z.prvni_rok`;

const kohortaSchema = z.object({
  prvni_rok: z.number().int(),
  zakazniku: z.number().int(),
  aktivnich_2026: z.number().int(),
  trzby_2026: z.number(),
});

export const getKohorty = () => queryRows(kohortySql, kohortaSchema);

export const nahradaOdchoduSql = `WITH ${zakaznikRokCte}, novy AS (
  SELECT zr.ODBER_ID FROM zakaznik z JOIN zakaznik_rok zr ON zr.ODBER_ID = z.ODBER_ID AND zr.ROK = 2026
  WHERE z.prvni_rok = 2026 ORDER BY zr.trzby DESC LIMIT 1
), odesly AS (
  SELECT zr.ODBER_ID FROM zakaznik z JOIN zakaznik_rok zr ON zr.ODBER_ID = z.ODBER_ID AND zr.ROK = 2025
  WHERE z.aktivni_2025 AND NOT z.aktivni_2026 ORDER BY zr.marze DESC LIMIT 1
), ceny_novy AS (
  SELECT POLOZKA_ID, sum(TRZBY_CZK) AS trzby, sum(MNOZSTVI) AS mnozstvi
  FROM prodeje_papyra WHERE ODBER_ID = (SELECT ODBER_ID FROM novy) AND ROK = 2026 AND POLOZKA_ID <> ''
  GROUP BY POLOZKA_ID HAVING sum(MNOZSTVI) > 0
), ceny_odesly AS (
  SELECT POLOZKA_ID, sum(TRZBY_CZK) / sum(MNOZSTVI) AS cena
  FROM prodeje_papyra WHERE ODBER_ID = (SELECT ODBER_ID FROM odesly) AND ROK = 2025 AND POLOZKA_ID <> ''
  GROUP BY POLOZKA_ID HAVING sum(MNOZSTVI) > 0
), shoda AS (
  SELECT count(*)::INTEGER AS shodnych_polozek,
    sum(n.trzby) / (SELECT sum(trzby) FROM ceny_novy) AS podil_trzeb_na_shodnych,
    sum(n.trzby) / sum(n.mnozstvi * o.cena) - 1 AS cenovy_rozdil
  FROM ceny_novy n JOIN ceny_odesly o USING (POLOZKA_ID)
)
SELECT
  (SELECT nazev FROM zakaznik_rok WHERE ODBER_ID = (SELECT ODBER_ID FROM novy) AND ROK = 2026) AS novy_nazev,
  (SELECT trzby FROM zakaznik_rok WHERE ODBER_ID = (SELECT ODBER_ID FROM novy) AND ROK = 2026) AS novy_trzby_2026,
  (SELECT marze FROM zakaznik_rok WHERE ODBER_ID = (SELECT ODBER_ID FROM novy) AND ROK = 2026) AS novy_marze_2026,
  (SELECT faktur FROM zakaznik_rok WHERE ODBER_ID = (SELECT ODBER_ID FROM novy) AND ROK = 2026)::INTEGER AS novy_faktur_2026,
  (SELECT nazev FROM zakaznik_rok WHERE ODBER_ID = (SELECT ODBER_ID FROM odesly) AND ROK = 2025) AS odesly_nazev,
  (SELECT trzby FROM zakaznik_rok WHERE ODBER_ID = (SELECT ODBER_ID FROM odesly) AND ROK = 2025) AS odesly_trzby_2025,
  (SELECT marze FROM zakaznik_rok WHERE ODBER_ID = (SELECT ODBER_ID FROM odesly) AND ROK = 2025) AS odesly_marze_2025,
  (SELECT faktur FROM zakaznik_rok WHERE ODBER_ID = (SELECT ODBER_ID FROM odesly) AND ROK = 2025)::INTEGER AS odesly_faktur_2025,
  shoda.*
FROM shoda`;

const nahradaOdchoduSchema = z.object({
  novy_nazev: z.string(),
  novy_trzby_2026: z.number(),
  novy_marze_2026: z.number(),
  novy_faktur_2026: z.number().int(),
  odesly_nazev: z.string(),
  odesly_trzby_2025: z.number(),
  odesly_marze_2025: z.number(),
  odesly_faktur_2025: z.number().int(),
  shodnych_polozek: z.number().int(),
  podil_trzeb_na_shodnych: z.number(),
  cenovy_rozdil: z.number(),
});

export const getNahradaOdchodu = async () => (await queryRows(nahradaOdchoduSql, nahradaOdchoduSchema))[0];
