import { LineChart } from "@/components/charts";
import { DataTable } from "@/components/data-table";
import { Evidence } from "@/components/evidence";
import { Interpretation, QuestionPage } from "@/components/question-page";
import {
  coKupovalNadnarodniRetailSql,
  ctvrtletniVyvojSql,
  getCoKupovalNadnarodniRetail,
  getCtvrtletniVyvoj,
  getKonecNadnarodnihoRetailu,
  getPredAPo,
  konecNadnarodnihoRetailuSql,
  predAPoSql,
} from "@/lib/analyses/c6-strukturalni-zmena";
import { formatMil, formatPct } from "@/lib/format";
import { fill, rich, texts } from "@/lib/texts";

const file = "src/lib/analyses/c6-strukturalni-zmena.ts";
const t = texts.otazky["strukturalni-zmena"];

const mesicText = (rokMesic: string) => {
  const [rok, mesic] = rokMesic.split("-");
  return fill(t.mesic, { mesic: Number(mesic), rok });
};

export default async function Page() {
  const [ctvrtleti, konec, predAPo, coKupoval] = await Promise.all([
    getCtvrtletniVyvoj(),
    getKonecNadnarodnihoRetailu(),
    getPredAPo(),
    getCoKupovalNadnarodniRetail(),
  ]);
  const pred = predAPo.find((row) => row.obdobi === "pred")!;
  const po = predAPo.find((row) => row.obdobi === "po")!;
  const posledni = konec.at(-1)!;
  const zaporneMesice = konec.filter((m) => m.marze_pct < 0).map((m) => mesicText(m.rok_mesic));
  const zakazniciPred = ctvrtleti.slice(0, 3).map((r) => r.zakazniku_nadnarodni_retail);
  const skupinaV = coKupoval.find((r) => r.skupina === "V")!;
  const skupinaO = coKupoval.find((r) => r.skupina === "O")!;
  const hodnoty = {
    zakaznikuMin: Math.min(...zakazniciPred),
    zakaznikuMax: Math.max(...zakazniciPred),
    predNadnarodniRetail: formatMil(pred.trzby_nadnarodni_retail),
    predExport: formatMil(pred.trzby_export),
    predSkupinaV: formatMil(pred.trzby_skupina_v),
    trzbyProsinec2021: formatMil(konec.find((m) => m.rok_mesic === "2021-12")?.trzby ?? null),
    zaporneMesice: zaporneMesice.join(t.a),
    posledniMesic: mesicText(posledni.rok_mesic),
    posledniTrzby: formatMil(posledni.trzby),
    posledniZakazniku: posledni.zakazniku,
    poCelkem: formatMil(po.trzby_celkem),
    predCelkem: formatMil(pred.trzby_celkem),
    poExport: formatMil(po.trzby_export),
    poSkupinaV: formatMil(po.trzby_skupina_v),
    poSkupinaO: formatMil(po.trzby_skupina_o),
    predSkupinaO: formatMil(pred.trzby_skupina_o),
    podilSkupinyV: formatPct(skupinaV.podil_nadnarodniho_retailu),
    podilSkupinyO: formatPct(skupinaO.podil_nadnarodniho_retailu),
    marzeSkupinyO: formatPct(skupinaO.marze_nadnarodni_retail),
  };

  return (
    <QuestionPage
      slug="strukturalni-zmena"
      shrnuti={{ ...hodnoty, poklesCelkem: formatPct(1 - po.trzby_celkem / pred.trzby_celkem) }}
    >
      <Interpretation title={t.odpoved.nadpis}>
        {t.odpoved.odstavce.map((odstavec) => (
          <p key={odstavec}>{rich(odstavec, hodnoty)}</p>
        ))}
      </Interpretation>

      <Evidence
        title={t.ctvrtletniVyvoj.nadpis}
        description={t.ctvrtletniVyvoj.popis}
        sources={[{ fn: "getCtvrtletniVyvoj", file, sql: ctvrtletniVyvojSql }]}
      >
        <LineChart
          data={ctvrtleti.map((r) => ({
            ctvrtleti: r.ctvrtleti,
            celkem: r.trzby_celkem,
            nadnarodni: r.trzby_nadnarodni_retail,
            export: r.trzby_export,
          }))}
          xKey="ctvrtleti"
          unit="mil"
          series={[
            { key: "celkem", label: t.ctvrtletniVyvoj.serie.celkem },
            { key: "nadnarodni", label: t.ctvrtletniVyvoj.serie.nadnarodni },
            { key: "export", label: t.ctvrtletniVyvoj.serie.export },
          ]}
        />
        <DataTable
          rows={ctvrtleti}
          rowKey={(r) => r.ctvrtleti}
          columns={[
            { label: t.ctvrtletniVyvoj.sloupce.ctvrtleti, render: (r) => r.ctvrtleti },
            { label: t.ctvrtletniVyvoj.sloupce.celkem, render: (r) => formatMil(r.trzby_celkem), align: "right" },
            {
              label: t.ctvrtletniVyvoj.sloupce.nadnarodniRetail,
              render: (r) => formatMil(r.trzby_nadnarodni_retail),
              align: "right",
            },
            {
              label: t.ctvrtletniVyvoj.sloupce.zakaznikuNadnarodniRetail,
              render: (r) => r.zakazniku_nadnarodni_retail,
              align: "right",
            },
            { label: t.ctvrtletniVyvoj.sloupce.export, render: (r) => formatMil(r.trzby_export), align: "right" },
            { label: t.ctvrtletniVyvoj.sloupce.skupinaV, render: (r) => formatMil(r.trzby_skupina_v), align: "right" },
            { label: t.ctvrtletniVyvoj.sloupce.skupinaO, render: (r) => formatMil(r.trzby_skupina_o), align: "right" },
          ]}
        />
      </Evidence>

      <Evidence
        title={t.konec.nadpis}
        sources={[{ fn: "getKonecNadnarodnihoRetailu", file, sql: konecNadnarodnihoRetailuSql }]}
      >
        <DataTable
          rows={konec}
          rowKey={(r) => r.rok_mesic}
          columns={[
            { label: t.konec.sloupce.mesic, render: (r) => r.rok_mesic },
            { label: t.konec.sloupce.trzby, render: (r) => formatMil(r.trzby), align: "right" },
            { label: t.konec.sloupce.marzePct, render: (r) => formatPct(r.marze_pct), align: "right" },
            { label: t.konec.sloupce.zakazniku, render: (r) => r.zakazniku, align: "right" },
          ]}
        />
      </Evidence>

      <Evidence title={t.predAPo.nadpis} description={t.predAPo.popis} sources={[{ fn: "getPredAPo", file, sql: predAPoSql }]}>
        <DataTable
          rows={[pred, po]}
          rowKey={(r) => r.obdobi}
          columns={[
            { label: t.predAPo.sloupce.obdobi, render: (r) => <span className="font-medium">{t.predAPo.obdobi[r.obdobi]}</span> },
            { label: t.predAPo.sloupce.ctvrtleti, render: (r) => r.ctvrtleti, align: "right" },
            { label: t.predAPo.sloupce.celkem, render: (r) => formatMil(r.trzby_celkem), align: "right" },
            { label: t.predAPo.sloupce.nadnarodniRetail, render: (r) => formatMil(r.trzby_nadnarodni_retail), align: "right" },
            { label: t.predAPo.sloupce.export, render: (r) => formatMil(r.trzby_export), align: "right" },
            { label: t.predAPo.sloupce.skupinaV, render: (r) => formatMil(r.trzby_skupina_v), align: "right" },
            { label: t.predAPo.sloupce.skupinaO, render: (r) => formatMil(r.trzby_skupina_o), align: "right" },
            { label: t.predAPo.sloupce.marzePct, render: (r) => formatPct(r.marze_pct), align: "right" },
          ]}
        />
      </Evidence>

      <Evidence
        title={t.coKupoval.nadpis}
        sources={[{ fn: "getCoKupovalNadnarodniRetail", file, sql: coKupovalNadnarodniRetailSql }]}
      >
        <DataTable
          rows={coKupoval}
          rowKey={(r) => r.skupina}
          columns={[
            { label: t.coKupoval.sloupce.skupina, render: (r) => r.skupina },
            { label: t.coKupoval.sloupce.trzby, render: (r) => formatMil(r.trzby_nadnarodni_retail), align: "right" },
            { label: t.coKupoval.sloupce.podil, render: (r) => formatPct(r.podil_nadnarodniho_retailu), align: "right" },
            { label: t.coKupoval.sloupce.marze, render: (r) => formatPct(r.marze_nadnarodni_retail), align: "right" },
          ]}
        />
      </Evidence>

      <Interpretation title={t.dukazyAHypoteza.nadpis}>
        {t.dukazyAHypoteza.odstavce.map((odstavec) => (
          <p key={odstavec}>{rich(odstavec, hodnoty)}</p>
        ))}
      </Interpretation>
    </QuestionPage>
  );
}
