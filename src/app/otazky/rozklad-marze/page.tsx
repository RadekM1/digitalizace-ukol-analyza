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

const file = "src/lib/analyses/a2-rozklad-marze.ts";

export default async function Page() {
  const [rozklad, celkova, skupinaO] = await Promise.all([getRozkladMarze(), getCelkovaMarze(), getMarzeSkupinyO()]);
  const efektMarze = rozklad.reduce((sum, row) => sum + row.efekt_marze, 0);
  const efektMixu = rozklad.reduce((sum, row) => sum + row.efekt_mixu, 0);
  const [marze2021, marze2026] = [celkova[0].marze_pct, celkova[1].marze_pct];
  const skutecnaZmena = marze2026 - marze2021;
  const [o2021, o2026] = skupinaO;

  return (
    <QuestionPage slug="rozklad-marze">
      <Interpretation title="Odpověď">
        <p>
          Marže (MARZE %) vzrostla z {formatPct(marze2021)} na {formatPct(marze2026)}, tedy o{" "}
          {formatPb(skutecnaZmena)}. Z toho <strong>{formatPb(efektMarze)}</strong> ({formatPct(efektMarze / skutecnaZmena)})
          udělalo zlepšení marže uvnitř skupin a <strong>{formatPb(efektMixu)}</strong> (
          {formatPct(efektMixu / skutecnaZmena)}) změna skladby prodeje mezi skupinami.
        </p>
        <p>
          <strong>Pro vedení:</strong> Hlavně prodáváme něco jiného. Zlepšení uvnitř skupin tvoří menší polovinu růstu – a
          ani to není celé skutečné: část efektu marže ve skupině O je jen odchod ztrátového nadnárodního retailu.
        </p>
      </Interpretation>

      <Evidence
        title="Rozklad změny marže 2021 → 2026 podle PS1_SKUPINA"
        description="Marže firmy = Σ podíl skupiny na tržbách × marže skupiny. Efekt marže = průměrný podíl obou let × změna marže skupiny. Efekt mixu = (průměrná marže skupiny − průměrná marže firmy) × změna podílu. Změny podílů se sečtou na nulu, takže odečtení průměrné marže firmy nemění součet, jen ukazuje, kterým skupinám přesun prospěl. Složky se sečtou na celkovou změnu přesně."
        sources={[
          { fn: "getRozkladMarze", file, sql: rozkladMarzeSql },
          { fn: "getCelkovaMarze", file, sql: celkovaMarzeSql },
        ]}
      >
        <DataTable
          rows={rozklad}
          rowKey={(r) => r.skupina}
          columns={[
            { label: "Skupina", render: (r) => <span className="font-medium">{r.skupina}</span> },
            { label: "Nejprodávanější položka", render: (r) => <span className="text-secondary">{r.nejprodavanejsi_polozka}</span> },
            { label: "Podíl 2021 → 2026", render: (r) => `${formatPct(r.podil_2021)} → ${formatPct(r.podil_2026)}`, align: "right" },
            { label: "Marže 2021 → 2026", render: (r) => `${formatPct(r.marze_2021)} → ${formatPct(r.marze_2026)}`, align: "right" },
            { label: "Efekt marže", render: (r) => formatPb(r.efekt_marze), align: "right" },
            { label: "Efekt mixu", render: (r) => formatPb(r.efekt_mixu), align: "right" },
          ]}
          footer={[
            "Celkem",
            "",
            "",
            `${formatPct(marze2021)} → ${formatPct(marze2026)}`,
            formatPb(efektMarze),
            formatPb(efektMixu),
          ]}
        />
        <p className="rounded-md bg-subtle px-4 py-3 text-sm">
          Kontrola: efekt marže {formatPb(efektMarze)} a efekt mixu {formatPb(efektMixu)} dávají dohromady{" "}
          <strong>{formatPb(efektMarze + efektMixu)}</strong>; skutečná změna {formatPct(marze2026)} −{" "}
          {formatPct(marze2021)} = <strong>{formatPb(skutecnaZmena)}</strong>.
        </p>
        <BarChart
          data={rozklad.slice(0, 5).map((r) => ({ skupina: r.skupina, marze: r.efekt_marze, mix: r.efekt_mixu }))}
          xKey="skupina"
          unit="pb"
          series={[
            { key: "marze", label: "Efekt marže" },
            { key: "mix", label: "Efekt mixu" },
          ]}
        />
      </Evidence>

      <Evidence
        title="I efekt marže je nadhodnocený"
        description={
          <>
            Skupině O v roce 2021 stahoval marži dolů nadnárodní retail ({formatPct(o2021.marze_nadnarodni_retail)}).
            Ostatním zákazníkům šla O v roce 2021 s marží {formatPct(o2021.marze_ostatni_zakaznici)}, v roce 2026 je to{" "}
            {formatPct(o2026.marze_ostatni_zakaznici)}. Pro stávající zákazníky se marže O ve skutečnosti nezlepšila –
            „zlepšení“ je jen odchod ztrátového obchodu.
          </>
        }
        sources={[{ fn: "getMarzeSkupinyO", file, sql: marzeSkupinyOSql }]}
      >
        <DataTable
          rows={skupinaO}
          rowKey={(r) => r.rok}
          columns={[
            { label: "Rok", render: (r) => r.rok },
            { label: "Marže O celkem", render: (r) => formatPct(r.marze_celkem), align: "right" },
            { label: "Nadnárodní retail", render: (r) => formatPct(r.marze_nadnarodni_retail), align: "right" },
            { label: "Ostatní zákazníci", render: (r) => formatPct(r.marze_ostatni_zakaznici), align: "right" },
          ]}
        />
      </Evidence>
    </QuestionPage>
  );
}
