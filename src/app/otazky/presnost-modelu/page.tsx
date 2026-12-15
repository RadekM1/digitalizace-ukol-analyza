import { DataTable } from "@/components/data-table";
import { Evidence } from "@/components/evidence";
import { Interpretation, QuestionPage } from "@/components/question-page";
import { Stat, StatGrid } from "@/components/stat";
import { vybranePravidlo } from "@/lib/analyses/d8-predikce-zakazniku";
import {
  getMaticeZamen,
  getPredikce2027,
  getPrehlednutiOdchodci,
  getSeznamKObvolani,
  maticeZamenSql,
  predikce2027Sql,
  prehlednutiOdchodciSql,
  seznamKObvolaniSql,
} from "@/lib/analyses/d9-presnost-modelu";
import { formatMil, formatPb, formatPct } from "@/lib/format";
import { fill, rich, texts } from "@/lib/texts";

const file = "src/lib/analyses/d9-presnost-modelu.ts";
const t = texts.otazky["presnost-modelu"];

export default async function Page() {
  const [matice, prehlednuti, predikce2027, kObvolani] = await Promise.all([
    getMaticeZamen(),
    getPrehlednutiOdchodci(),
    getPredikce2027(),
    getSeznamKObvolani(),
  ]);
  const odesli = matice.predikce_odejde_odesel + matice.predikce_zustane_odesel;
  const presnostVsichni = (matice.predikce_zustane_zustal + matice.predikce_odejde_zustal) / matice.zakazniku;
  const presnost = (matice.predikce_odejde_odesel + matice.predikce_zustane_zustal) / matice.zakazniku;
  const presnostKladne =
    matice.predikce_odejde_odesel / (matice.predikce_odejde_odesel + matice.predikce_odejde_zustal);
  const uplnost = matice.predikce_odejde_odesel / odesli;
  const nejvetsiPrehlednuty = prehlednuti[0];
  const marze2027 = predikce2027.reduce((sum, row) => sum + row.marze_2026, 0);

  const radkyMatice = [
    { predikce: t.matice.predikceOdejde, odesel: matice.predikce_odejde_odesel, zustal: matice.predikce_odejde_zustal },
    { predikce: t.matice.predikceZustane, odesel: matice.predikce_zustane_odesel, zustal: matice.predikce_zustane_zustal },
  ];

  return (
    <QuestionPage
      slug="presnost-modelu"
      shrnuti={{
        presnost: formatPct(presnost),
        presnostVsichni: formatPct(presnostVsichni),
        uplnost: formatPct(uplnost),
        marzePrehlednutych: formatMil(matice.marze_prehlednutych_odchodcu),
        nejvetsiPrehlednuty: nejvetsiPrehlednuty.nazev,
        marzeNejvetsiho: formatMil(nejvetsiPrehlednuty.marze_2025),
        odesli,
        zakazniku: matice.zakazniku,
      }}
    >
      <Interpretation title={t.zaklad.nadpis}>
        <p>
          {rich(t.zaklad.text, {
            presnostVsichni: formatPct(presnostVsichni),
            odesli,
            zakazniku: matice.zakazniku,
            pravidlo: texts.otazky["predikce-zakazniku"].pravidla[vybranePravidlo],
            presnost: formatPct(presnost),
            rozdil: formatPb(presnost - presnostVsichni),
          })}
        </p>
      </Interpretation>

      <StatGrid>
        <Stat label={t.ukazatele.presnostVsichni} value={formatPct(presnostVsichni)} />
        <Stat label={t.ukazatele.presnost} value={formatPct(presnost)} />
        <Stat label={t.ukazatele.presnostKladne} value={formatPct(presnostKladne)} note={t.ukazatele.presnostKladnePoznamka} />
        <Stat label={t.ukazatele.uplnost} value={formatPct(uplnost)} note={t.ukazatele.uplnostPoznamka} />
      </StatGrid>

      <Evidence title={t.matice.nadpis} sources={[{ fn: "getMaticeZamen", file, sql: maticeZamenSql }]}>
        <DataTable
          rows={radkyMatice}
          rowKey={(r) => r.predikce}
          columns={[
            { label: t.matice.sloupce.predikce, render: (r) => <span className="font-medium">{r.predikce}</span> },
            { label: t.matice.sloupce.odesel, render: (r) => r.odesel, align: "right" },
            { label: t.matice.sloupce.zustal, render: (r) => r.zustal, align: "right" },
          ]}
        />
      </Evidence>

      <Evidence
        title={t.obchodniPohled.nadpis}
        description={fill(t.obchodniPohled.popis, {
          marzeZachycenych: formatMil(matice.marze_zachycenych_odchodcu),
          marzePrehlednutych: formatMil(matice.marze_prehlednutych_odchodcu),
          nejvetsiPrehlednuty: nejvetsiPrehlednuty.nazev,
          marzeNejvetsiho: formatMil(nejvetsiPrehlednuty.marze_2025),
        })}
        sources={[{ fn: "getPrehlednutiOdchodci", file, sql: prehlednutiOdchodciSql }]}
      >
        <DataTable
          rows={prehlednuti}
          rowKey={(r) => r.nazev}
          columns={[
            { label: t.obchodniPohled.sloupce.odchodce, render: (r) => <span className="font-medium">{r.nazev}</span> },
            { label: t.obchodniPohled.sloupce.trzby2025, render: (r) => formatMil(r.trzby_2025), align: "right" },
            { label: t.obchodniPohled.sloupce.marze2025, render: (r) => formatMil(r.marze_2025), align: "right" },
            { label: t.obchodniPohled.sloupce.faktur2025, render: (r) => r.faktur_2025, align: "right" },
            { label: t.obchodniPohled.sloupce.aktivnichLet, render: (r) => r.aktivnich_roku, align: "right" },
          ]}
        />
      </Evidence>

      <Evidence
        title={fill(t.predikce2027.nadpis, { pocet: predikce2027.length })}
        description={fill(t.predikce2027.popis, { marze: formatMil(marze2027) })}
        sources={[{ fn: "getPredikce2027", file, sql: predikce2027Sql }]}
      >
        <DataTable
          rows={predikce2027}
          rowKey={(r) => r.nazev}
          columns={[
            { label: t.predikce2027.sloupce.odberatel, render: (r) => r.nazev },
            { label: t.predikce2027.sloupce.trzby2026, render: (r) => formatMil(r.trzby_2026), align: "right" },
            { label: t.predikce2027.sloupce.marze2026, render: (r) => formatMil(r.marze_2026), align: "right" },
            { label: t.predikce2027.sloupce.faktur2026, render: (r) => r.faktur_2026, align: "right" },
            { label: t.predikce2027.sloupce.aktivnichLet, render: (r) => r.aktivnich_roku, align: "right" },
          ]}
        />
      </Evidence>

      <Evidence
        title={t.obvolat.nadpis}
        description={t.obvolat.popis}
        sources={[{ fn: "getSeznamKObvolani", file, sql: seznamKObvolaniSql }]}
      >
        <DataTable
          rows={kObvolani}
          rowKey={(r) => r.nazev}
          columns={[
            { label: t.obvolat.sloupce.poradi, render: (r) => kObvolani.indexOf(r) + 1, align: "right" },
            { label: t.obvolat.sloupce.odberatel, render: (r) => <span className="font-medium">{r.nazev}</span> },
            {
              label: t.obvolat.sloupce.duvod,
              render: (r) => fill(t.obvolat.duvody[r.priorita - 1], { kriteria: r.kriteria ?? "" }),
            },
            { label: t.obvolat.sloupce.marzeVSazce, render: (r) => formatMil(r.marze_v_sazce), align: "right" },
          ]}
        />
      </Evidence>
    </QuestionPage>
  );
}
