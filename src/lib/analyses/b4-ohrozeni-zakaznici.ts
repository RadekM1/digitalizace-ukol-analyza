import { z } from "zod";
import { queryRows } from "../motherduck";

export const ohrozeniZakazniciSql = `WITH nakupni_dny AS (
  SELECT DISTINCT ODBER_ID, DATUM::DATE AS den
  FROM prodeje_papyra_cisty
  WHERE TRZBY_CZK > 0
), intervaly AS (
  SELECT ODBER_ID, median(den - predchozi_den) AS obvykly_interval_dni, max(den) AS posledni_nakup
  FROM (SELECT *, lag(den) OVER (PARTITION BY ODBER_ID ORDER BY den) AS predchozi_den FROM nakupni_dny)
  GROUP BY ODBER_ID
), zakaznik AS (
  SELECT ODBER_ID,
    any_value(ODBER_NAZEV) AS nazev,
    coalesce(sum(TRZBY_CZK) FILTER (WHERE ROK = 2024), 0) AS trzby_2024,
    coalesce(sum(TRZBY_CZK) FILTER (WHERE ROK = 2025), 0) AS trzby_2025,
    coalesce(sum(TRZBY_CZK) FILTER (WHERE ROK = 2026), 0) AS trzby_2026,
    coalesce(sum(MARZE) FILTER (WHERE ROK = 2025), 0) AS marze_2025,
    count(DISTINCT FAKTURA) FILTER (WHERE ROK = 2025 AND POLOLETI = 'P2' AND FAKTURA LIKE 'FA%')::INTEGER AS faktur_2p_2025,
    count(DISTINCT FAKTURA) FILTER (WHERE ROK = 2026 AND POLOLETI = 'P2' AND FAKTURA LIKE 'FA%')::INTEGER AS faktur_2p_2026
  FROM prodeje_papyra_cisty
  GROUP BY ODBER_ID
), kriteria AS (
  SELECT z.*, i.obvykly_interval_dni, i.posledni_nakup,
    (DATE '2026-12-31' - i.posledni_nakup)::INTEGER AS dni_od_nakupu,
    z.trzby_2026 < 0.6 * z.trzby_2025 AS a_propad_trzeb,
    (DATE '2026-12-31' - i.posledni_nakup) > 90
      AND (DATE '2026-12-31' - i.posledni_nakup) > 3 * i.obvykly_interval_dni AS b_dlouho_nenakoupil,
    z.faktur_2p_2026 < 0.5 * z.faktur_2p_2025 AS c_mene_objednavek,
    z.trzby_2025 < z.trzby_2024 AND z.trzby_2026 < z.trzby_2025 AND z.trzby_2026 < 0.7 * z.trzby_2024 AS d_dlouhodoby_pokles
  FROM zakaznik z
  JOIN intervaly i USING (ODBER_ID)
  WHERE z.trzby_2025 >= 100000
)
SELECT ODBER_ID AS odber_id, nazev, trzby_2024, trzby_2025, trzby_2026, marze_2025,
  faktur_2p_2025, faktur_2p_2026, obvykly_interval_dni, posledni_nakup, dni_od_nakupu,
  a_propad_trzeb, b_dlouho_nenakoupil, c_mene_objednavek, d_dlouhodoby_pokles
FROM kriteria
WHERE a_propad_trzeb OR b_dlouho_nenakoupil OR c_mene_objednavek OR d_dlouhodoby_pokles
ORDER BY marze_2025 DESC`;

const ohrozenyZakaznikSchema = z.object({
  odber_id: z.string(),
  nazev: z.string(),
  trzby_2024: z.number(),
  trzby_2025: z.number(),
  trzby_2026: z.number(),
  marze_2025: z.number(),
  faktur_2p_2025: z.number().int(),
  faktur_2p_2026: z.number().int(),
  obvykly_interval_dni: z.number(),
  posledni_nakup: z.date(),
  dni_od_nakupu: z.number().int(),
  a_propad_trzeb: z.boolean(),
  b_dlouho_nenakoupil: z.boolean(),
  c_mene_objednavek: z.boolean(),
  d_dlouhodoby_pokles: z.boolean(),
});

export type OhrozenyZakaznik = z.infer<typeof ohrozenyZakaznikSchema>;

export const getOhrozeniZakaznici = () => queryRows(ohrozeniZakazniciSql, ohrozenyZakaznikSchema);
