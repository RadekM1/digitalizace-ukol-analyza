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

const file = "src/lib/analyses/c6-strukturalni-zmena.ts";

const mesicText = (rokMesic: string) => {
  const [rok, mesic] = rokMesic.split("-");
  return `${Number(mesic)}/${rok}`;
};

export default async function Page() {
  const [ctvrtleti, konec, predAPo, coKupoval] = await Promise.all([
    getCtvrtletniVyvoj(),
    getKonecNadnarodnihoRetailu(),
    getPredAPo(),
    getCoKupovalNadnarodniRetail(),
  ]);
  const pred = predAPo.find((row) => row.obdobi.startsWith("Před"))!;
  const po = predAPo.find((row) => row.obdobi.startsWith("Po"))!;
  const posledni = konec.at(-1)!;
  const zaporneMesice = konec.filter((m) => m.marze_pct < 0).map((m) => mesicText(m.rok_mesic));
  const zakazniciPred = ctvrtleti.slice(0, 3).map((r) => r.zakazniku_nadnarodni_retail);
  const skupinaV = coKupoval.find((r) => r.skupina === "V")!;
  const skupinaO = coKupoval.find((r) => r.skupina === "O")!;

  return (
    <QuestionPage slug="strukturalni-zmena">
      <Interpretation title="Odpověď: konec nadnárodního retailu (přelom 2021/2022)">
        <p>
          <strong>Před:</strong> v 1.–3. čtvrtletí 2021 nakupovalo {Math.min(...zakazniciPred)}–{Math.max(...zakazniciPred)} zahraničních
          řetězců (ODBER_SKUP = „Nadnarodni retail“) v průměru za {formatMil(pred.trzby_nadnarodni_retail)} za čtvrtletí.
          Export dělal {formatMil(pred.trzby_export)} a skupina V {formatMil(pred.trzby_skupina_v)} za čtvrtletí.
        </p>
        <p>
          <strong>Kdy:</strong> od října 2021 tržby klesají, v prosinci jsou na{" "}
          {formatMil(konec.find((m) => m.rok_mesic === "2021-12")?.trzby ?? null)}, v měsících {zaporneMesice.join(" a ")}{" "}
          se zápornou marží. Naposledy nakoupili v {mesicText(posledni.rok_mesic)} ({formatMil(posledni.trzby)}, {posledni.zakazniku}{" "}
          zákazníci).
        </p>
        <p>
          <strong>Po:</strong> od 2. čtvrtletí 2022 nula a už se to nevrátilo. Celkové tržby jsou v průměru{" "}
          {formatMil(po.trzby_celkem)} za čtvrtletí místo {formatMil(pred.trzby_celkem)}, export {formatMil(po.trzby_export)}
          , skupina V {formatMil(po.trzby_skupina_v)} a skupina O {formatMil(po.trzby_skupina_o)} místo{" "}
          {formatMil(pred.trzby_skupina_o)}.
        </p>
      </Interpretation>

      <Evidence
        title="Čtvrtletní tržby: celkem, nadnárodní retail a export"
        description="Zlom je vidět v Q4 2021 – Q1 2022. Po něm se celkové tržby ustálily na nové, nižší úrovni a nadnárodní retail se už neobjevil."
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
            { key: "celkem", label: "Tržby celkem" },
            { key: "nadnarodni", label: "Nadnárodní retail" },
            { key: "export", label: "Export (REGION = export)" },
          ]}
        />
        <DataTable
          rows={ctvrtleti}
          rowKey={(r) => r.ctvrtleti}
          columns={[
            { label: "Čtvrtletí", render: (r) => r.ctvrtleti },
            { label: "Celkem", render: (r) => formatMil(r.trzby_celkem), align: "right" },
            { label: "Nadnárodní retail", render: (r) => formatMil(r.trzby_nadnarodni_retail), align: "right" },
            { label: "Zákazníků NR", render: (r) => r.zakazniku_nadnarodni_retail, align: "right" },
            { label: "Export", render: (r) => formatMil(r.trzby_export), align: "right" },
            { label: "Skupina V", render: (r) => formatMil(r.trzby_skupina_v), align: "right" },
            { label: "Skupina O", render: (r) => formatMil(r.trzby_skupina_o), align: "right" },
          ]}
        />
      </Evidence>

      <Evidence
        title="Měsíc po měsíci: jak nadnárodní retail skončil"
        sources={[{ fn: "getKonecNadnarodnihoRetailu", file, sql: konecNadnarodnihoRetailuSql }]}
      >
        <DataTable
          rows={konec}
          rowKey={(r) => r.rok_mesic}
          columns={[
            { label: "Měsíc", render: (r) => r.rok_mesic },
            { label: "Tržby", render: (r) => formatMil(r.trzby), align: "right" },
            { label: "MARZE %", render: (r) => formatPct(r.marze_pct), align: "right" },
            { label: "Zákazníků", render: (r) => r.zakazniku, align: "right" },
          ]}
        />
      </Evidence>

      <Evidence
        title="Před a po: průměr za čtvrtletí"
        description="2021 Q4 a 2022 Q1 jsou přechodové období a do průměrů nevstupují."
        sources={[{ fn: "getPredAPo", file, sql: predAPoSql }]}
      >
        <DataTable
          rows={[pred, po]}
          rowKey={(r) => r.obdobi}
          columns={[
            { label: "Období", render: (r) => <span className="font-medium">{r.obdobi}</span> },
            { label: "Čtvrtletí", render: (r) => r.ctvrtleti, align: "right" },
            { label: "Celkem", render: (r) => formatMil(r.trzby_celkem), align: "right" },
            { label: "Nadnárodní retail", render: (r) => formatMil(r.trzby_nadnarodni_retail), align: "right" },
            { label: "Export", render: (r) => formatMil(r.trzby_export), align: "right" },
            { label: "Skupina V", render: (r) => formatMil(r.trzby_skupina_v), align: "right" },
            { label: "Skupina O", render: (r) => formatMil(r.trzby_skupina_o), align: "right" },
            { label: "MARZE %", render: (r) => formatPct(r.marze_pct), align: "right" },
          ]}
        />
      </Evidence>

      <Evidence
        title="Co nadnárodní retail kupoval (2021)"
        sources={[{ fn: "getCoKupovalNadnarodniRetail", file, sql: coKupovalNadnarodniRetailSql }]}
      >
        <DataTable
          rows={coKupoval}
          rowKey={(r) => r.skupina}
          columns={[
            { label: "Skupina PS1", render: (r) => r.skupina },
            { label: "Tržby od NR", render: (r) => formatMil(r.trzby_nadnarodni_retail), align: "right" },
            { label: "Podíl NR na skupině", render: (r) => formatPct(r.podil_nadnarodniho_retailu), align: "right" },
            { label: "MARZE % u NR", render: (r) => formatPct(r.marze_nadnarodni_retail), align: "right" },
          ]}
        />
      </Evidence>

      <Interpretation title="Co dokazují data a co je hypotéza">
        <p>
          <strong>Data dokazují:</strong> kdy se změna stala (Q4 2021 – Q1 2022), o koho šlo (zákazníci skupiny
          „Nadnarodni retail“) a co kupovali – {formatPct(skupinaV.podil_nadnarodniho_retailu)} skupiny V a{" "}
          {formatPct(skupinaO.podil_nadnarodniho_retailu)} skupiny O, tu se zápornou marží{" "}
          {formatPct(skupinaO.marze_nadnarodni_retail)}. Dokazují také, že se nevrátili.
        </p>
        <p>
          <strong>Hypotéza:</strong> konec smluv nebo vědomý odchod z nevýdělečného obchodu. Záporná marže v posledních
          měsících tomu odpovídá, ale kdo od koho odešel, z dat nepoznáme.
        </p>
      </Interpretation>
    </QuestionPage>
  );
}
