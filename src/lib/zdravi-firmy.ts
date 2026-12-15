import type { RocniUkazatel } from "@/lib/analyses/a1-zdravi-firmy";
import { formatInt, formatMil, formatPct } from "@/lib/format";
import { texts } from "@/lib/texts";

const t = texts.otazky["zdravi-firmy"];

export const ukazatele: {
  nazev: string;
  proc: string;
  hodnota: (rok: RocniUkazatel) => number;
  format: (value: number) => string;
  vyssiJeLepsi: boolean;
}[] = [
  { ...t.ukazatele.trzby, hodnota: (r) => r.trzby, format: formatMil, vyssiJeLepsi: true },
  { ...t.ukazatele.marze, hodnota: (r) => r.marze, format: formatMil, vyssiJeLepsi: true },
  { ...t.ukazatele.marzePct, hodnota: (r) => r.marze_pct, format: formatPct, vyssiJeLepsi: true },
  { ...t.ukazatele.aktivniZakaznici, hodnota: (r) => r.aktivni_zakaznici, format: formatInt, vyssiJeLepsi: true },
  { ...t.ukazatele.top10, hodnota: (r) => r.podil_top10_na_marzi, format: formatPct, vyssiJeLepsi: false },
];

export const relativniZmena = (od: number, na: number) => (na - od) / Math.abs(od);

export const hodnoceni = (od: number, na: number, vyssiJeLepsi: boolean) => {
  const zmena = relativniZmena(od, na);
  if (Math.abs(zmena) < 0.01) return "stejne";
  return zmena > 0 === vyssiJeLepsi ? "lepsi" : "horsi";
};

export const formatZmena = (od: number, na: number) => {
  const zmena = relativniZmena(od, na);
  return `${zmena >= 0 ? "+" : ""}${formatPct(zmena)}`;
};

export function zdraviFirmy(roky: RocniUkazatel[]) {
  const rok = (value: number) => roky.find((row) => row.rok === value)!;
  const [r2021, r2025, r2026] = [rok(2021), rok(2025), rok(2026)];
  const trzbyBezNadnarodnihoRetailu2021 = r2021.trzby - r2021.trzby_nadnarodni_retail;
  const hodnoty = {
    poklesTrzeb: formatPct(-relativniZmena(r2021.trzby, r2026.trzby)),
    trzby2021: formatMil(r2021.trzby),
    trzby2026: formatMil(r2026.trzby),
    marzePct2021: formatPct(r2021.marze_pct),
    marzePct2026: formatPct(r2026.marze_pct),
    poklesMarze: formatPct(-relativniZmena(r2021.marze, r2026.marze)),
    zakaznici2021: r2021.aktivni_zakaznici,
    zakaznici2026: r2026.aktivni_zakaznici,
    top10_2021: formatPct(r2021.podil_top10_na_marzi),
    top10_2026: formatPct(r2026.podil_top10_na_marzi),
    poklesBezNadnarodnihoRetailu: formatPct(-relativniZmena(trzbyBezNadnarodnihoRetailu2021, r2026.trzby)),
  };
  return { r2021, r2025, r2026, hodnoty };
}
