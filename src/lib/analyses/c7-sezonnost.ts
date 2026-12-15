import { z } from "zod";
import { queryRows } from "../motherduck";

export const sezonniIndexySql = `WITH mesice AS (
  SELECT MESIC::INTEGER AS mesic,
    sum(TRZBY_CZK) AS celkem,
    sum(TRZBY_CZK) FILTER (WHERE PS1_SKUPINA = 'S') AS skupina_s,
    sum(TRZBY_CZK) FILTER (WHERE PS1_SKUPINA = 'O') AS skupina_o,
    sum(TRZBY_CZK) FILTER (WHERE PS1_SKUPINA = 'P') AS skupina_p,
    sum(TRZBY_CZK) FILTER (WHERE ODBER_SKUP = 'Velkoobchod') AS velkoobchod,
    sum(TRZBY_CZK) FILTER (WHERE ODBER_SKUP = 'Retezce') AS retezce
  FROM prodeje_papyra_cisty
  WHERE ROK BETWEEN 2022 AND 2026
  GROUP BY mesic
)
SELECT mesic,
  100 * celkem / avg(celkem) OVER () AS celkem,
  100 * skupina_s / avg(skupina_s) OVER () AS skupina_s,
  100 * skupina_o / avg(skupina_o) OVER () AS skupina_o,
  100 * skupina_p / avg(skupina_p) OVER () AS skupina_p,
  100 * velkoobchod / avg(velkoobchod) OVER () AS velkoobchod,
  100 * retezce / avg(retezce) OVER () AS retezce
FROM mesice
ORDER BY mesic`;

const sezonniIndexSchema = z.object({
  mesic: z.number().int(),
  celkem: z.number(),
  skupina_s: z.number(),
  skupina_o: z.number(),
  skupina_p: z.number(),
  velkoobchod: z.number(),
  retezce: z.number(),
});

export const getSezonniIndexy = () => queryRows(sezonniIndexySql, sezonniIndexSchema);

export const typickePolozkySql = `WITH polozky AS (
  SELECT PS1_SKUPINA AS skupina, POLOZKA_NAZEV AS polozka, sum(TRZBY_CZK) AS trzby
  FROM prodeje_papyra_cisty
  WHERE PS1_SKUPINA IN ('S', 'O', 'P') AND ROK BETWEEN 2022 AND 2026
  GROUP BY PS1_SKUPINA, POLOZKA_NAZEV
)
SELECT skupina, polozka, trzby
FROM polozky
QUALIFY row_number() OVER (PARTITION BY skupina ORDER BY trzby DESC) <= 3
ORDER BY skupina, trzby DESC`;

const typickaPolozkaSchema = z.object({
  skupina: z.string(),
  polozka: z.string(),
  trzby: z.number(),
});

export const getTypickePolozky = () => queryRows(typickePolozkySql, typickaPolozkaSchema);
