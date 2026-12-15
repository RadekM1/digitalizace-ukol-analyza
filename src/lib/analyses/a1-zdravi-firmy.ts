import { z } from "zod";
import { queryRows } from "../motherduck";

export const rocniUkazateleSql = `WITH zakaznik_rok AS (
  SELECT ROK, ODBER_ID, sum(TRZBY_CZK) AS trzby, sum(MARZE) AS marze
  FROM prodeje_papyra_cisty
  GROUP BY ROK, ODBER_ID
), zakaznici AS (
  SELECT ROK,
    count(*) FILTER (WHERE trzby > 0)::INTEGER AS aktivni_zakaznici,
    sum(marze) FILTER (WHERE poradi <= 10) / sum(marze) AS podil_top10_na_marzi
  FROM (SELECT *, row_number() OVER (PARTITION BY ROK ORDER BY marze DESC) AS poradi FROM zakaznik_rok)
  GROUP BY ROK
)
SELECT p.ROK AS rok,
  sum(p.TRZBY_CZK) AS trzby,
  coalesce(sum(p.TRZBY_CZK) FILTER (WHERE p.ODBER_SKUP = 'Nadnarodni retail'), 0) AS trzby_nadnarodni_retail,
  sum(p.MARZE) AS marze,
  sum(p.MARZE) / sum(p.TRZBY_CZK) AS marze_pct,
  (sum(p.TRZBY_CZK) - sum(p.NAKLADY_CZK)) / sum(p.TRZBY_CZK) AS hruba_marze_pct,
  sum(p.KRYCI_PRISPEVEK) / sum(p.TRZBY_CZK) AS kryci_prispevek_pct,
  sum(p.OPN_CZK) / sum(p.TRZBY_CZK) AS opn_pct,
  any_value(z.aktivni_zakaznici) AS aktivni_zakaznici,
  any_value(z.podil_top10_na_marzi) AS podil_top10_na_marzi
FROM prodeje_papyra_cisty p
JOIN zakaznici z USING (ROK)
GROUP BY p.ROK
ORDER BY p.ROK`;

const rocniUkazatelSchema = z.object({
  rok: z.number().int(),
  trzby: z.number(),
  trzby_nadnarodni_retail: z.number(),
  marze: z.number(),
  marze_pct: z.number(),
  hruba_marze_pct: z.number(),
  kryci_prispevek_pct: z.number(),
  opn_pct: z.number(),
  aktivni_zakaznici: z.number().int(),
  podil_top10_na_marzi: z.number(),
});

export type RocniUkazatel = z.infer<typeof rocniUkazatelSchema>;

export const getRocniUkazatele = () => queryRows(rocniUkazateleSql, rocniUkazatelSchema);

export const kontrolaVzorceMarzeSql = `SELECT
  count(MARZE)::INTEGER AS radku,
  count(*) FILTER (WHERE MARZE IS NULL)::INTEGER AS bez_marze,
  count(*) FILTER (WHERE abs(MARZE - (TRZBY_CZK - NAKLADY_CZK - OPN_CZK)) > 0.02)::INTEGER AS marze_nesedi
FROM prodeje_papyra_cisty`;

const kontrolaVzorceMarzeSchema = z.object({
  radku: z.number().int(),
  bez_marze: z.number().int(),
  marze_nesedi: z.number().int(),
});

export const getKontrolaVzorceMarze = async () =>
  (await queryRows(kontrolaVzorceMarzeSql, kontrolaVzorceMarzeSchema))[0];

export const mesicniOpnSql = `SELECT
  MESIC::INTEGER AS mesic,
  sum(OPN_CZK) FILTER (WHERE ROK = 2025) / sum(TRZBY_CZK) FILTER (WHERE ROK = 2025) AS opn_2025,
  sum(OPN_CZK) FILTER (WHERE ROK = 2026) / sum(TRZBY_CZK) FILTER (WHERE ROK = 2026) AS opn_2026
FROM prodeje_papyra_cisty
WHERE ROK IN (2025, 2026)
GROUP BY MESIC
ORDER BY MESIC`;

const mesicniOpnSchema = z.object({
  mesic: z.number().int(),
  opn_2025: z.number(),
  opn_2026: z.number(),
});

export const getMesicniOpn = () => queryRows(mesicniOpnSql, mesicniOpnSchema);
