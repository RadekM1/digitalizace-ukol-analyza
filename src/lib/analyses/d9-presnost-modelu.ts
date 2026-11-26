import { z } from "zod";
import { queryRows } from "../motherduck";
import { ohrozeniZakazniciSql } from "./b4-ohrozeni-zakaznici";
import { prechodyCte, vybranePravidlo } from "./d8-predikce-zakazniku";

export const maticeZamenSql = `WITH ${prechodyCte}, test AS (
  SELECT *, (${vybranePravidlo.vyraz}) AS predikce_zustane FROM prechody WHERE ROK = 2025
)
SELECT
  count(*)::INTEGER AS zakazniku,
  count(*) FILTER (WHERE NOT predikce_zustane AND NOT zustal)::INTEGER AS predikce_odejde_odesel,
  count(*) FILTER (WHERE NOT predikce_zustane AND zustal)::INTEGER AS predikce_odejde_zustal,
  count(*) FILTER (WHERE predikce_zustane AND NOT zustal)::INTEGER AS predikce_zustane_odesel,
  count(*) FILTER (WHERE predikce_zustane AND zustal)::INTEGER AS predikce_zustane_zustal,
  coalesce(sum(marze) FILTER (WHERE NOT predikce_zustane AND NOT zustal), 0) AS marze_zachycenych_odchodcu,
  coalesce(sum(marze) FILTER (WHERE predikce_zustane AND NOT zustal), 0) AS marze_prehlednutych_odchodcu
FROM test`;

const maticeZamenSchema = z.object({
  zakazniku: z.number().int(),
  predikce_odejde_odesel: z.number().int(),
  predikce_odejde_zustal: z.number().int(),
  predikce_zustane_odesel: z.number().int(),
  predikce_zustane_zustal: z.number().int(),
  marze_zachycenych_odchodcu: z.number(),
  marze_prehlednutych_odchodcu: z.number(),
});

export const getMaticeZamen = async () => (await queryRows(maticeZamenSql, maticeZamenSchema))[0];

export const prehlednutiOdchodciSql = `WITH ${prechodyCte}
SELECT nazev, trzby AS trzby_2025, marze AS marze_2025, faktur::INTEGER AS faktur_2025, aktivnich_roku::INTEGER AS aktivnich_roku
FROM prechody
WHERE ROK = 2025 AND NOT zustal AND (${vybranePravidlo.vyraz})
ORDER BY marze DESC
LIMIT 5`;

const prehlednutySchema = z.object({
  nazev: z.string(),
  trzby_2025: z.number(),
  marze_2025: z.number(),
  faktur_2025: z.number().int(),
  aktivnich_roku: z.number().int(),
});

export const getPrehlednutiOdchodci = () => queryRows(prehlednutiOdchodciSql, prehlednutySchema);

export const predikce2027Sql = `WITH ${prechodyCte}
SELECT nazev, trzby AS trzby_2026, marze AS marze_2026, faktur::INTEGER AS faktur_2026, aktivnich_roku::INTEGER AS aktivnich_roku
FROM prechody
WHERE ROK = 2026 AND NOT (${vybranePravidlo.vyraz})
ORDER BY marze DESC`;

const predikce2027Schema = z.object({
  nazev: z.string(),
  trzby_2026: z.number(),
  marze_2026: z.number(),
  faktur_2026: z.number().int(),
  aktivnich_roku: z.number().int(),
});

export const getPredikce2027 = () => queryRows(predikce2027Sql, predikce2027Schema);

export const seznamKObvolaniSql = `WITH ${prechodyCte}, prvni_rok AS (
  SELECT ODBER_ID, min(ROK) AS prvni_rok FROM zakaznik_rok GROUP BY ODBER_ID
), kandidati AS (
  (SELECT 1 AS priorita, 'Udržet: největší podíl na marži 2026' AS duvod, ODBER_ID, nazev, marze AS marze_v_sazce
   FROM zakaznik_rok WHERE ROK = 2026 ORDER BY marze DESC LIMIT 5)
  UNION ALL
  (SELECT 2, 'Nový: zvednout ceny a marži', zr.ODBER_ID, zr.nazev, zr.marze
   FROM zakaznik_rok zr JOIN prvni_rok p USING (ODBER_ID)
   WHERE zr.ROK = 2026 AND p.prvni_rok = 2026 ORDER BY zr.trzby DESC LIMIT 1)
  UNION ALL
  (SELECT 3, 'Získat zpět: v roce 2026 nenakoupil', ODBER_ID, nazev, marze
   FROM prechody WHERE ROK = 2025 AND NOT zustal ORDER BY marze DESC LIMIT 1)
  UNION ALL
  SELECT 4, 'Slábnoucí (kritéria ' || concat_ws(', ',
      CASE WHEN a_propad_trzeb THEN 'A' END, CASE WHEN b_dlouho_nenakoupil THEN 'B' END,
      CASE WHEN c_mene_objednavek THEN 'C' END, CASE WHEN d_dlouhodoby_pokles THEN 'D' END) || ')',
    odber_id, nazev, marze_2025
  FROM (${ohrozeniZakazniciSql})
)
SELECT priorita::INTEGER AS priorita, duvod, nazev, marze_v_sazce
FROM kandidati
QUALIFY row_number() OVER (PARTITION BY ODBER_ID ORDER BY priorita) = 1
ORDER BY priorita, marze_v_sazce DESC
LIMIT 20`;

const kObvolaniSchema = z.object({
  priorita: z.number().int(),
  duvod: z.string(),
  nazev: z.string(),
  marze_v_sazce: z.number(),
});

export const getSeznamKObvolani = () => queryRows(seznamKObvolaniSql, kObvolaniSchema);
