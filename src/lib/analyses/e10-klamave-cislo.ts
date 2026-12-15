import { z } from "zod";
import { queryRows } from "../motherduck";

const stornoCte = `storno AS (
  SELECT d.FAKTURA AS dobropis, f.FAKTURA AS faktura, d.POLOZKA_ID, d.TRZBY_CZK AS castka_dobropisu
  FROM prodeje_papyra_cisty d
  JOIN prodeje_papyra_cisty f
    ON f.ODBER_ID = d.ODBER_ID AND f.POLOZKA_ID = d.POLOZKA_ID
   AND f.TRZBY_CZK = -d.TRZBY_CZK AND f.FAKTURA LIKE 'FA%'
  WHERE d.FAKTURA LIKE 'DB%' AND d.TRZBY_CZK <= -10000000
), storno_radky AS (
  SELECT dobropis AS doklad, POLOZKA_ID, castka_dobropisu AS castka FROM storno
  UNION ALL
  SELECT faktura, POLOZKA_ID, -castka_dobropisu FROM storno
)`;

export const dobropisyPodleRokuSql = `WITH ${stornoCte}
SELECT p.ROK AS rok,
  sum(p.TRZBY_CZK) FILTER (WHERE p.FAKTURA LIKE 'FA%') AS hruba_fakturace,
  coalesce(sum(p.TRZBY_CZK) FILTER (WHERE p.FAKTURA LIKE 'DB%'), 0) AS dobropisy,
  sum(p.TRZBY_CZK) AS ciste_trzby,
  coalesce(sum(p.TRZBY_CZK) FILTER (WHERE s.doklad IS NOT NULL AND p.FAKTURA LIKE 'FA%'), 0) AS stornovana_fakturace,
  coalesce(sum(p.TRZBY_CZK) FILTER (WHERE s.doklad IS NOT NULL AND p.FAKTURA LIKE 'DB%'), 0) AS storno_dobropisy
FROM prodeje_papyra_cisty p
LEFT JOIN storno_radky s ON s.doklad = p.FAKTURA AND s.POLOZKA_ID = p.POLOZKA_ID AND s.castka = p.TRZBY_CZK
GROUP BY p.ROK
ORDER BY p.ROK`;

const dobropisyRokSchema = z.object({
  rok: z.number().int(),
  hruba_fakturace: z.number(),
  dobropisy: z.number(),
  ciste_trzby: z.number(),
  stornovana_fakturace: z.number(),
  storno_dobropisy: z.number(),
});

export const getDobropisyPodleRoku = () => queryRows(dobropisyPodleRokuSql, dobropisyRokSchema);

export const stornovanaDvojiceSql = `WITH ${stornoCte}
SELECT p.FAKTURA AS doklad, p.DATUM AS datum, p.ODBER_NAZEV AS odberatel, p.ZEME AS zeme,
  p.POLOZKA_NAZEV AS polozka, p.MNOZSTVI AS mnozstvi, p.PRODEJNI_CENA_MJ AS cena_za_mj, p.TRZBY_CZK AS castka
FROM prodeje_papyra_cisty p
JOIN storno_radky s ON s.doklad = p.FAKTURA AND s.POLOZKA_ID = p.POLOZKA_ID AND s.castka = p.TRZBY_CZK
ORDER BY p.DATUM, p.FAKTURA`;

const stornoRadekSchema = z.object({
  doklad: z.string(),
  datum: z.date(),
  odberatel: z.string(),
  zeme: z.string(),
  polozka: z.string(),
  mnozstvi: z.number(),
  cena_za_mj: z.number(),
  castka: z.number(),
});

export const getStornovanaDvojice = () => queryRows(stornovanaDvojiceSql, stornoRadekSchema);

export const nejvetsiRadkySql = `SELECT FAKTURA AS doklad, ODBER_NAZEV AS odberatel, TRZBY_CZK AS castka
FROM prodeje_papyra_cisty
ORDER BY abs(TRZBY_CZK) DESC
LIMIT 6`;

const nejvetsiRadekSchema = z.object({
  doklad: z.string(),
  odberatel: z.string(),
  castka: z.number(),
});

export const getNejvetsiRadky = () => queryRows(nejvetsiRadkySql, nejvetsiRadekSchema);
