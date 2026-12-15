import { DataTable } from "@/components/data-table";
import { Evidence } from "@/components/evidence";
import { Interpretation, QuestionPage } from "@/components/question-page";
import {
  getKohorty,
  getNahradaOdchodu,
  getSrovnaniSkupin,
  kohortySql,
  nahradaOdchoduSql,
  srovnaniSkupinSql,
} from "@/lib/analyses/b5-novi-zakaznici";
import { formatDecimal, formatInt, formatMil, formatPct } from "@/lib/format";
import { fill, rich, texts } from "@/lib/texts";

const file = "src/lib/analyses/b5-novi-zakaznici.ts";
const t = texts.otazky["novi-zakaznici"];

export default async function Page() {
  const [kohorty, skupiny, nahrada] = await Promise.all([getKohorty(), getSrovnaniSkupin(), getNahradaOdchodu()]);
  const [, novi2026, novi2022, odesli] = skupiny;
  const pozdejsiKohorty = kohorty.filter((k) => k.prvni_rok >= 2022);
  const zakaznikuOd2022 = pozdejsiKohorty.reduce((sum, k) => sum + k.zakazniku, 0);
  const marzeNoveho = nahrada.novy_marze_2026 / nahrada.novy_trzby_2026;
  const marzeOdeslelo = nahrada.odesly_marze_2025 / nahrada.odesly_trzby_2025;
  const radky = t.nahrada.radky;

  const srovnani = [
    { ukazatel: radky.rok, odesly: radky.rokOdesly, novy: radky.rokNovy },
    { ukazatel: radky.trzby, odesly: formatMil(nahrada.odesly_trzby_2025), novy: formatMil(nahrada.novy_trzby_2026) },
    { ukazatel: radky.marze, odesly: formatMil(nahrada.odesly_marze_2025), novy: formatMil(nahrada.novy_marze_2026) },
    { ukazatel: radky.marzePct, odesly: formatPct(marzeOdeslelo), novy: formatPct(marzeNoveho) },
    { ukazatel: radky.faktur, odesly: formatInt(nahrada.odesly_faktur_2025), novy: formatInt(nahrada.novy_faktur_2026) },
  ];

  const hodnoty = {
    pocetNovych2026: novi2026.pocet,
    trzbyNovych2026: formatMil(novi2026.trzby),
    zakaznikuOd2022,
    aktivnichOd2022: novi2022.pocet,
    medianFaktur: formatDecimal(novi2022.median_faktur),
    marzeNovych: formatPct(novi2026.marze_pct),
    marzeOdeslych: formatPct(odesli.marze_pct),
    novy: nahrada.novy_nazev,
    odesly: nahrada.odesly_nazev,
    podilTrzeb: formatPct(nahrada.novy_trzby_2026 / nahrada.odesly_trzby_2025),
    podilMarze: formatPct(nahrada.novy_marze_2026 / nahrada.odesly_marze_2025),
    shodnychPolozek: nahrada.shodnych_polozek,
    podilShodnych: formatPct(nahrada.podil_trzeb_na_shodnych),
    cenovyRozdil: formatPct(-nahrada.cenovy_rozdil),
  };

  return (
    <QuestionPage slug="novi-zakaznici" shrnuti={hodnoty}>
      <Interpretation title={t.odpoved.nadpis}>
        {t.odpoved.odstavce.map((odstavec) => (
          <p key={odstavec}>{rich(odstavec, hodnoty)}</p>
        ))}
      </Interpretation>

      <Evidence title={t.kohorty.nadpis} description={t.kohorty.popis} sources={[{ fn: "getKohorty", file, sql: kohortySql }]}>
        <DataTable
          rows={kohorty}
          rowKey={(k) => k.prvni_rok}
          columns={[
            { label: t.kohorty.sloupce.prvniRok, render: (k) => k.prvni_rok },
            { label: t.kohorty.sloupce.zakazniku, render: (k) => k.zakazniku, align: "right" },
            { label: t.kohorty.sloupce.aktivnich2026, render: (k) => k.aktivnich_2026, align: "right" },
            { label: t.kohorty.sloupce.trzby2026, render: (k) => formatMil(k.trzby_2026), align: "right" },
          ]}
        />
      </Evidence>

      <Evidence title={t.skupiny.nadpis} sources={[{ fn: "getSrovnaniSkupin", file, sql: srovnaniSkupinSql }]}>
        <DataTable
          rows={skupiny}
          rowKey={(s) => s.skupina}
          highlight={(s) => s === novi2026}
          columns={[
            { label: t.skupiny.sloupce.skupina, render: (s) => <span className="font-medium">{t.skupiny.nazvy[s.skupina]}</span> },
            { label: t.skupiny.sloupce.pocet, render: (s) => s.pocet, align: "right" },
            { label: t.skupiny.sloupce.trzby, render: (s) => formatMil(s.trzby), align: "right" },
            { label: t.skupiny.sloupce.marzePct, render: (s) => formatPct(s.marze_pct), align: "right" },
            { label: t.skupiny.sloupce.medianFaktur, render: (s) => formatDecimal(s.median_faktur), align: "right" },
            { label: t.skupiny.sloupce.medianTrzeb, render: (s) => formatMil(s.median_trzeb), align: "right" },
          ]}
        />
      </Evidence>

      <Evidence
        title={fill(t.nahrada.nadpis, { novy: nahrada.novy_nazev, odesly: nahrada.odesly_nazev })}
        description={fill(t.nahrada.popis, { cenovyRozdil: formatPct(nahrada.cenovy_rozdil) })}
        sources={[{ fn: "getNahradaOdchodu", file, sql: nahradaOdchoduSql }]}
      >
        <DataTable
          rows={srovnani}
          rowKey={(r) => r.ukazatel}
          columns={[
            { label: t.nahrada.sloupce.ukazatel, render: (r) => <span className="font-medium">{r.ukazatel}</span> },
            { label: fill(t.nahrada.sloupce.odesly, { nazev: nahrada.odesly_nazev }), render: (r) => r.odesly, align: "right" },
            { label: fill(t.nahrada.sloupce.novy, { nazev: nahrada.novy_nazev }), render: (r) => r.novy, align: "right" },
          ]}
        />
      </Evidence>
    </QuestionPage>
  );
}
