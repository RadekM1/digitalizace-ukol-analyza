import { LineChart } from "@/components/charts";
import { DataTable } from "@/components/data-table";
import { Evidence } from "@/components/evidence";
import { Interpretation, QuestionPage } from "@/components/question-page";
import { getSezonniIndexy, getTypickePolozky, sezonniIndexySql, typickePolozkySql } from "@/lib/analyses/c7-sezonnost";
import { formatInt, formatMil, formatPct } from "@/lib/format";

const file = "src/lib/analyses/c7-sezonnost.ts";

const mesice = ["leden", "únor", "březen", "duben", "květen", "červen", "červenec", "srpen", "září", "říjen", "listopad", "prosinec"];
const zkratkyMesicu = ["led", "úno", "bře", "dub", "kvě", "čvn", "čvc", "srp", "zář", "říj", "lis", "pro"];

export default async function Page() {
  const [indexy, polozky] = await Promise.all([getSezonniIndexy(), getTypickePolozky()]);
  const mesic = (cislo: number) => indexy.find((row) => row.mesic === cislo)!;
  const [leden, unor, kveten, cervenec, prosinec] = [mesic(1), mesic(2), mesic(5), mesic(7), mesic(12)];
  const odchylka = (skupina: number, celkem: number) => formatPct(skupina / celkem - 1);

  return (
    <QuestionPage slug="sezonnost">
      <Interpretation title="Odpověď">
        <p>
          Index 100 = průměrný měsíc v letech 2022–2026 (rok 2021 vynechávám kvůli nadnárodnímu retailu, který profil
          zkresluje). Porovnávám tři největší produktové skupiny PS1: <strong>S</strong> (sešity a bloky),{" "}
          <strong>O</strong> (obaly – krabice, obálky, fólie) a <strong>P</strong> (psací potřeby). Názvy skupin jsem
          odvodil z nejprodávanějších položek, v datech nejsou.
        </p>
        <p>
          Celofiremní profil skrývá, že skupina <strong>O má vrchol v lednu ({formatInt(leden.skupina_o)}) a únoru (
          {formatInt(unor.skupina_o)}) a propad v červenci ({formatInt(cervenec.skupina_o)})</strong>, tedy skoro opačně
          než sešity (leden {formatInt(leden.skupina_s)}, květen {formatInt(kveten.skupina_s)}, červenec{" "}
          {formatInt(cervenec.skupina_s)}). Skupina P nemá prosincový propad – v prosinci má index{" "}
          {formatInt(prosinec.skupina_p)} proti {formatInt(prosinec.celkem)} u celé firmy, zato v únoru a dubnu klesá víc než
          průměr.
        </p>
        <p>
          <strong>Proč na tom záleží při plánování výroby:</strong> kdo plánuje podle celkového profilu, v lednu podcení
          obaly o {odchylka(leden.skupina_o, leden.celkem)} a v únoru o {odchylka(unor.skupina_o, unor.celkem)}, a naopak
          nadhodnotí sešity. Jde o jiné linky a jiný materiál, takže kapacity a zásoby je potřeba plánovat zvlášť po
          skupinách, ne podle průměru.
        </p>
      </Interpretation>

      <Evidence
        title="Sezónní index podle měsíce: celkem vs. skupiny S, O, P"
        sources={[{ fn: "getSezonniIndexy", file, sql: sezonniIndexySql }]}
      >
        <LineChart
          data={indexy.map((r) => ({
            mesic: zkratkyMesicu[r.mesic - 1],
            celkem: r.celkem,
            s: r.skupina_s,
            o: r.skupina_o,
            p: r.skupina_p,
          }))}
          xKey="mesic"
          unit="index"
          reference={100}
          series={[
            { key: "celkem", label: "Celá firma" },
            { key: "s", label: "S – sešity a bloky" },
            { key: "o", label: "O – obaly" },
            { key: "p", label: "P – psací potřeby" },
          ]}
        />
        <DataTable
          rows={indexy}
          rowKey={(r) => r.mesic}
          columns={[
            { label: "Měsíc", render: (r) => mesice[r.mesic - 1] },
            { label: "Celkem", render: (r) => formatInt(r.celkem), align: "right" },
            { label: "S", render: (r) => formatInt(r.skupina_s), align: "right" },
            { label: "O", render: (r) => formatInt(r.skupina_o), align: "right" },
            { label: "P", render: (r) => formatInt(r.skupina_p), align: "right" },
            { label: "Velkoobchod", render: (r) => formatInt(r.velkoobchod), align: "right" },
            { label: "Řetězce", render: (r) => formatInt(r.retezce), align: "right" },
          ]}
        />
      </Evidence>

      <Evidence
        title="Z čeho jsou odvozené názvy skupin"
        description="Tři nejprodávanější položky každé skupiny v letech 2022–2026."
        sources={[{ fn: "getTypickePolozky", file, sql: typickePolozkySql }]}
      >
        <DataTable
          rows={polozky}
          rowKey={(r) => `${r.skupina}-${r.polozka}`}
          columns={[
            { label: "Skupina", render: (r) => r.skupina },
            { label: "Položka", render: (r) => r.polozka },
            { label: "Tržby 2022–2026", render: (r) => formatMil(r.trzby), align: "right" },
          ]}
        />
      </Evidence>
    </QuestionPage>
  );
}
