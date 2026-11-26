import { DataTable } from "@/components/data-table";
import { Evidence } from "@/components/evidence";
import { Interpretation, QuestionPage } from "@/components/question-page";
import {
  getPopulace,
  getVyhodnoceniPravidel,
  populaceSql,
  pravidla,
  vybranePravidlo,
  vyhodnoceniPravidelSql,
} from "@/lib/analyses/d8-predikce-zakazniku";
import { formatPb, formatPct } from "@/lib/format";

const file = "src/lib/analyses/d8-predikce-zakazniku.ts";

export default async function Page() {
  const [vyhodnoceni, populace] = await Promise.all([getVyhodnoceniPravidel(), getPopulace()]);
  const nejlepsiNaLadeni = vyhodnoceni.reduce((best, row) => (row.presnost_ladeni > best.presnost_ladeni ? row : best));
  const vsichni = vyhodnoceni.find((row) => row.poradi === 0)!;
  const nejlepsiNaTestu = vyhodnoceni.reduce((best, row) => (row.presnost_test_2025_26 > best.presnost_test_2025_26 ? row : best));
  const test = populace.find((row) => row.rok === 2025)!;

  return (
    <QuestionPage slug="predikce-zakazniku">
      <Interpretation title="Návrh experimentu">
        <p>
          <strong>Populace:</strong> zákazníci s kladnými čistými tržbami v roce Y. <strong>Cíl:</strong> má kladné tržby
          i v roce Y + 1. Pravidla jsem ladil na přechodech 2022→23, 2023→24 a 2024→25 (přechod 2021→22 vynechávám, je
          zkreslený koncem nadnárodního retailu). <strong>Test</strong> je přechod 2025→26 ({test.aktivnich_zakazniku}{" "}
          zákazníků), který při výběru pravidla nebyl vidět. Pravidlo se vybírá jen podle průměru na ladění.
        </p>
        <p>
          Kandidáti jsou záměrně jednoduchá pravidla – počet faktur, délka vztahu, doba od posledního nákupu, objem. Na
          šesti letech dat a pár stovkách zákazníků by složitější model jen přeučil šum.
        </p>
      </Interpretation>

      <Evidence
        title="Populace v jednotlivých přechodech"
        sources={[{ fn: "getPopulace", file, sql: populaceSql }]}
      >
        <DataTable
          rows={populace}
          rowKey={(r) => r.rok}
          highlight={(r) => r.rok === 2025}
          columns={[
            { label: "Přechod", render: (r) => `${r.rok} → ${r.rok + 1}${r.rok === 2025 ? " (test)" : " (ladění)"}` },
            { label: "Aktivních zákazníků", render: (r) => r.aktivnich_zakazniku, align: "right" },
            { label: "Zůstalo", render: (r) => r.zustalo, align: "right" },
            { label: "Odešlo", render: (r) => r.odeslo, align: "right" },
            { label: "Podíl odchodů", render: (r) => formatPct(r.odeslo / r.aktivnich_zakazniku), align: "right" },
          ]}
        />
      </Evidence>

      <Evidence
        title="Přesnost kandidátních pravidel"
        description="Přesnost = podíl zákazníků, u kterých pravidlo správně předpovědělo, zda zůstanou. Zvýrazněné pravidlo má nejlepší průměr na ladění."
        sources={[{ fn: "getVyhodnoceniPravidel", file, sql: vyhodnoceniPravidelSql }]}
      >
        <DataTable
          rows={vyhodnoceni}
          rowKey={(r) => r.poradi}
          highlight={(r) => r.poradi === nejlepsiNaLadeni.poradi}
          columns={[
            { label: "Pravidlo „zůstane, pokud …“", render: (r) => <span className="font-medium">{r.pravidlo}</span> },
            { label: "SQL výraz", render: (r) => <code className="font-mono text-xs">{pravidla[r.poradi].vyraz}</code> },
            { label: "2022→23", render: (r) => formatPct(r.presnost_2022_23), align: "right" },
            { label: "2023→24", render: (r) => formatPct(r.presnost_2023_24), align: "right" },
            { label: "2024→25", render: (r) => formatPct(r.presnost_2024_25), align: "right" },
            { label: "Průměr ladění", render: (r) => <strong>{formatPct(r.presnost_ladeni)}</strong>, align: "right" },
            { label: "Test 2025→26", render: (r) => formatPct(r.presnost_test_2025_26), align: "right" },
          ]}
        />
      </Evidence>

      <Interpretation title="Výsledek">
        <p>
          Zvolené pravidlo: <strong>„{nejlepsiNaLadeni.pravidlo}“</strong> – na ladění mělo nejlepší průměr (
          {formatPct(nejlepsiNaLadeni.presnost_ladeni)}). Na testu 2025→26 dosáhlo{" "}
          <strong>{formatPct(nejlepsiNaLadeni.presnost_test_2025_26)}</strong>. Pravidlo „zůstanou všichni“ má na testu{" "}
          {formatPct(vsichni.presnost_test_2025_26)}, takže zlepšení je jen{" "}
          {formatPb(nejlepsiNaLadeni.presnost_test_2025_26 - vsichni.presnost_test_2025_26)} – podrobně v otázce 9.
        </p>
        {nejlepsiNaTestu.poradi !== nejlepsiNaLadeni.poradi && (
          <p>
            Pravidlo „{nejlepsiNaTestu.pravidlo}“ by na testu vyšlo lépe ({formatPct(nejlepsiNaTestu.presnost_test_2025_26)}
            ), ale vybírat podle testu by bylo podvádění – test by pak přestal být nezávislý.
          </p>
        )}
        {vybranePravidlo.nazev !== nejlepsiNaLadeni.pravidlo && (
          <p className="text-critical">
            Pozor: otázka 9 používá pravidlo „{vybranePravidlo.nazev}“, které už není nejlepší na ladění.
          </p>
        )}
      </Interpretation>
    </QuestionPage>
  );
}
