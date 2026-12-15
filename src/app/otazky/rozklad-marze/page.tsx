import { BarChart } from "@/components/charts";
import { DataTable } from "@/components/data-table";
import { Evidence } from "@/components/evidence";
import { Interpretation, QuestionPage } from "@/components/question-page";
import {
  celkovaMarzeSql,
  getCelkovaMarze,
  getMarzeSkupinyO,
  getRozkladMarze,
  marzeSkupinyOSql,
  rozkladMarzeSql,
} from "@/lib/analyses/a2-rozklad-marze";
import { formatPb, formatPct } from "@/lib/format";
import { fill, rich, texts } from "@/lib/texts";

const file = "src/lib/analyses/a2-rozklad-marze.ts";
const t = texts.otazky["rozklad-marze"];
const zmena = (od: number | null, na: number | null) => [formatPct(od), formatPct(na)].join(texts.spolecne.sipka);

export default async function Page() {
  const [rozklad, celkova, skupinaO] = await Promise.all([getRozkladMarze(), getCelkovaMarze(), getMarzeSkupinyO()]);
  const efektMarze = rozklad.reduce((sum, row) => sum + row.efekt_marze, 0);
  const efektMixu = rozklad.reduce((sum, row) => sum + row.efekt_mixu, 0);
  const [marze2021, marze2026] = [celkova[0].marze_pct, celkova[1].marze_pct];
  const skutecnaZmena = marze2026 - marze2021;
  const [o2021, o2026] = skupinaO;
  const hodnoty = {
    marze2021: formatPct(marze2021),
    marze2026: formatPct(marze2026),
    zmena: formatPb(skutecnaZmena),
    efektMarze: formatPb(efektMarze),
    podilEfektuMarze: formatPct(efektMarze / skutecnaZmena),
    efektMixu: formatPb(efektMixu),
    podilEfektuMixu: formatPct(efektMixu / skutecnaZmena),
    soucet: formatPb(efektMarze + efektMixu),
  };

  return (
    <QuestionPage
      slug="rozklad-marze"
      shrnuti={{
        ...hodnoty,
        marzeOstatni2021: formatPct(o2021.marze_ostatni_zakaznici),
        marzeOstatni2026: formatPct(o2026.marze_ostatni_zakaznici),
      }}
    >
      <Interpretation title={t.odpoved.nadpis}>
        {t.odpoved.odstavce.map((odstavec) => (
          <p key={odstavec}>{rich(odstavec, hodnoty)}</p>
        ))}
      </Interpretation>

      <Evidence
        title={t.rozklad.nadpis}
        description={t.rozklad.popis}
        sources={[
          { fn: "getRozkladMarze", file, sql: rozkladMarzeSql },
          { fn: "getCelkovaMarze", file, sql: celkovaMarzeSql },
        ]}
      >
        <DataTable
          rows={rozklad}
          rowKey={(r) => r.skupina}
          columns={[
            { label: t.rozklad.sloupce.skupina, render: (r) => <span className="font-medium">{r.skupina}</span> },
            {
              label: t.rozklad.sloupce.nejprodavanejsiPolozka,
              render: (r) => <span className="text-secondary">{r.nejprodavanejsi_polozka}</span>,
            },
            { label: t.rozklad.sloupce.podil, render: (r) => zmena(r.podil_2021, r.podil_2026), align: "right" },
            { label: t.rozklad.sloupce.marze, render: (r) => zmena(r.marze_2021, r.marze_2026), align: "right" },
            { label: t.rozklad.sloupce.efektMarze, render: (r) => formatPb(r.efekt_marze), align: "right" },
            { label: t.rozklad.sloupce.efektMixu, render: (r) => formatPb(r.efekt_mixu), align: "right" },
          ]}
          footer={[t.rozklad.celkem, "", "", zmena(marze2021, marze2026), formatPb(efektMarze), formatPb(efektMixu)]}
        />
        <p className="rounded-md bg-subtle px-4 py-3 text-sm">{rich(t.rozklad.kontrola, hodnoty)}</p>
        <BarChart
          data={rozklad.slice(0, 5).map((r) => ({ skupina: r.skupina, marze: r.efekt_marze, mix: r.efekt_mixu }))}
          xKey="skupina"
          unit="pb"
          series={[
            { key: "marze", label: t.rozklad.serie.marze },
            { key: "mix", label: t.rozklad.serie.mix },
          ]}
        />
      </Evidence>

      <Evidence
        title={t.skupinaO.nadpis}
        description={fill(t.skupinaO.popis, {
          marzeNadnarodniRetail: formatPct(o2021.marze_nadnarodni_retail),
          marzeOstatni2021: formatPct(o2021.marze_ostatni_zakaznici),
          marzeOstatni2026: formatPct(o2026.marze_ostatni_zakaznici),
        })}
        sources={[{ fn: "getMarzeSkupinyO", file, sql: marzeSkupinyOSql }]}
      >
        <DataTable
          rows={skupinaO}
          rowKey={(r) => r.rok}
          columns={[
            { label: t.skupinaO.sloupce.rok, render: (r) => r.rok },
            { label: t.skupinaO.sloupce.marzeCelkem, render: (r) => formatPct(r.marze_celkem), align: "right" },
            { label: t.skupinaO.sloupce.nadnarodniRetail, render: (r) => formatPct(r.marze_nadnarodni_retail), align: "right" },
            { label: t.skupinaO.sloupce.ostatniZakaznici, render: (r) => formatPct(r.marze_ostatni_zakaznici), align: "right" },
          ]}
        />
      </Evidence>
    </QuestionPage>
  );
}
