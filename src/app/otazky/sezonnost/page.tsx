import { LineChart } from "@/components/charts";
import { DataTable } from "@/components/data-table";
import { Evidence } from "@/components/evidence";
import { Interpretation, QuestionPage } from "@/components/question-page";
import { getSezonniIndexy, getTypickePolozky, sezonniIndexySql, typickePolozkySql } from "@/lib/analyses/c7-sezonnost";
import { formatInt, formatMil, formatPct } from "@/lib/format";
import { rich, texts } from "@/lib/texts";

const file = "src/lib/analyses/c7-sezonnost.ts";
const t = texts.otazky.sezonnost;

export default async function Page() {
  const [indexy, polozky] = await Promise.all([getSezonniIndexy(), getTypickePolozky()]);
  const mesic = (cislo: number) => indexy.find((row) => row.mesic === cislo)!;
  const [leden, unor, kveten, cervenec, prosinec] = [mesic(1), mesic(2), mesic(5), mesic(7), mesic(12)];
  const odchylka = (skupina: number, celkem: number) => formatPct(skupina / celkem - 1);
  const hodnoty = {
    oLeden: formatInt(leden.skupina_o),
    oUnor: formatInt(unor.skupina_o),
    oCervenec: formatInt(cervenec.skupina_o),
    sLeden: formatInt(leden.skupina_s),
    sKveten: formatInt(kveten.skupina_s),
    sCervenec: formatInt(cervenec.skupina_s),
    pProsinec: formatInt(prosinec.skupina_p),
    celkemProsinec: formatInt(prosinec.celkem),
    odchylkaLeden: odchylka(leden.skupina_o, leden.celkem),
    odchylkaUnor: odchylka(unor.skupina_o, unor.celkem),
  };

  return (
    <QuestionPage slug="sezonnost" shrnuti={hodnoty}>
      <Interpretation title={t.odpoved.nadpis}>
        {t.odpoved.odstavce.map((odstavec) => (
          <p key={odstavec}>{rich(odstavec, hodnoty)}</p>
        ))}
      </Interpretation>

      <Evidence title={t.indexy.nadpis} sources={[{ fn: "getSezonniIndexy", file, sql: sezonniIndexySql }]}>
        <LineChart
          data={indexy.map((r) => ({
            mesic: t.zkratkyMesicu[r.mesic - 1],
            celkem: r.celkem,
            s: r.skupina_s,
            o: r.skupina_o,
            p: r.skupina_p,
          }))}
          xKey="mesic"
          unit="index"
          reference={100}
          series={[
            { key: "celkem", label: t.indexy.serie.celkem },
            { key: "s", label: t.indexy.serie.s },
            { key: "o", label: t.indexy.serie.o },
            { key: "p", label: t.indexy.serie.p },
          ]}
        />
        <DataTable
          rows={indexy}
          rowKey={(r) => r.mesic}
          columns={[
            { label: t.indexy.sloupce.mesic, render: (r) => t.mesice[r.mesic - 1] },
            { label: t.indexy.sloupce.celkem, render: (r) => formatInt(r.celkem), align: "right" },
            { label: t.indexy.sloupce.s, render: (r) => formatInt(r.skupina_s), align: "right" },
            { label: t.indexy.sloupce.o, render: (r) => formatInt(r.skupina_o), align: "right" },
            { label: t.indexy.sloupce.p, render: (r) => formatInt(r.skupina_p), align: "right" },
            { label: t.indexy.sloupce.velkoobchod, render: (r) => formatInt(r.velkoobchod), align: "right" },
            { label: t.indexy.sloupce.retezce, render: (r) => formatInt(r.retezce), align: "right" },
          ]}
        />
      </Evidence>

      <Evidence
        title={t.nazvySkupin.nadpis}
        description={t.nazvySkupin.popis}
        sources={[{ fn: "getTypickePolozky", file, sql: typickePolozkySql }]}
      >
        <DataTable
          rows={polozky}
          rowKey={(r) => `${r.skupina}-${r.polozka}`}
          columns={[
            { label: t.nazvySkupin.sloupce.skupina, render: (r) => r.skupina },
            { label: t.nazvySkupin.sloupce.polozka, render: (r) => r.polozka },
            { label: t.nazvySkupin.sloupce.trzby, render: (r) => formatMil(r.trzby), align: "right" },
          ]}
        />
      </Evidence>
    </QuestionPage>
  );
}
