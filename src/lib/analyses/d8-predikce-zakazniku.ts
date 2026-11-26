import { z } from "zod";
import { queryRows } from "../motherduck";

export const prechodyCte = `zakaznik_rok AS (
  SELECT ODBER_ID, ROK, any_value(ODBER_NAZEV) AS nazev,
    sum(TRZBY_CZK) AS trzby, sum(MARZE) AS marze,
    count(DISTINCT FAKTURA) FILTER (WHERE FAKTURA LIKE 'FA%') AS faktur,
    max(DATUM::DATE) FILTER (WHERE TRZBY_CZK > 0) AS posledni_nakup
  FROM prodeje_papyra
  GROUP BY ODBER_ID, ROK
), aktivni AS (
  SELECT *, count(*) OVER (PARTITION BY ODBER_ID ORDER BY ROK) AS aktivnich_roku
  FROM zakaznik_rok
  WHERE trzby > 0
), prechody AS (
  SELECT a.*,
    make_date(a.ROK, 12, 31) - a.posledni_nakup AS dni_od_nakupu,
    n.ODBER_ID IS NOT NULL AS zustal
  FROM aktivni a
  LEFT JOIN aktivni n ON n.ODBER_ID = a.ODBER_ID AND n.ROK = a.ROK + 1
)`;

export const pravidla = [
  { nazev: "Zůstanou všichni", vyraz: "true" },
  { nazev: "Aspoň 2 faktury v roce", vyraz: "faktur >= 2" },
  { nazev: "Aktivní aspoň 3. rok", vyraz: "aktivnich_roku >= 3" },
  { nazev: "Aspoň 2 faktury nebo aktivní aspoň 3. rok", vyraz: "faktur >= 2 OR aktivnich_roku >= 3" },
  { nazev: "Poslední nákup nejvýš 180 dní před koncem roku", vyraz: "dni_od_nakupu <= 180" },
  { nazev: "Tržby v roce aspoň 50 tis. Kč", vyraz: "trzby >= 50000" },
] as const;

export const vybranePravidlo = pravidla[3];

const presnost = (rok: number) =>
  `avg((predikce_zustane = zustal)::INTEGER) FILTER (WHERE ROK = ${rok})`;

export const vyhodnoceniPravidelSql = `WITH ${prechodyCte}, predikce AS (
  ${pravidla
    .map((pravidlo, poradi) => `SELECT ${poradi} AS poradi, '${pravidlo.nazev}' AS pravidlo, ROK, zustal, (${pravidlo.vyraz}) AS predikce_zustane FROM prechody`)
    .join("\n  UNION ALL\n  ")}
)
SELECT poradi::INTEGER AS poradi, pravidlo,
  ${presnost(2022)} AS presnost_2022_23,
  ${presnost(2023)} AS presnost_2023_24,
  ${presnost(2024)} AS presnost_2024_25,
  (${presnost(2022)} + ${presnost(2023)} + ${presnost(2024)}) / 3 AS presnost_ladeni,
  ${presnost(2025)} AS presnost_test_2025_26
FROM predikce
WHERE ROK BETWEEN 2022 AND 2025
GROUP BY poradi, pravidlo
ORDER BY poradi`;

const vyhodnoceniSchema = z.object({
  poradi: z.number().int(),
  pravidlo: z.string(),
  presnost_2022_23: z.number(),
  presnost_2023_24: z.number(),
  presnost_2024_25: z.number(),
  presnost_ladeni: z.number(),
  presnost_test_2025_26: z.number(),
});

export const getVyhodnoceniPravidel = () => queryRows(vyhodnoceniPravidelSql, vyhodnoceniSchema);

export const populaceSql = `WITH ${prechodyCte}
SELECT ROK AS rok,
  count(*)::INTEGER AS aktivnich_zakazniku,
  count(*) FILTER (WHERE zustal)::INTEGER AS zustalo,
  count(*) FILTER (WHERE NOT zustal)::INTEGER AS odeslo
FROM prechody
WHERE ROK BETWEEN 2022 AND 2025
GROUP BY ROK
ORDER BY ROK`;

const populaceSchema = z.object({
  rok: z.number().int(),
  aktivnich_zakazniku: z.number().int(),
  zustalo: z.number().int(),
  odeslo: z.number().int(),
});

export const getPopulace = () => queryRows(populaceSql, populaceSchema);
