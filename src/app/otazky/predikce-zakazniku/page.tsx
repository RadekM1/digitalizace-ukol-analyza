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
import { fill, rich, texts } from "@/lib/texts";

const file = "src/lib/analyses/d8-predikce-zakazniku.ts";
const t = texts.otazky["predikce-zakazniku"];

export default async function Page() {
  const [vyhodnoceni, populace] = await Promise.all([getVyhodnoceniPravidel(), getPopulace()]);
  const nejlepsiNaLadeni = vyhodnoceni.reduce((best, row) => (row.presnost_ladeni > best.presnost_ladeni ? row : best));
  const vsichni = vyhodnoceni.find((row) => row.poradi === 0)!;
  const nejlepsiNaTestu = vyhodnoceni.reduce((best, row) => (row.presnost_test_2025_26 > best.presnost_test_2025_26 ? row : best));
  const test = populace.find((row) => row.rok === 2025)!;

  return (
    <QuestionPage
      slug="predikce-zakazniku"
      shrnuti={{
        pravidlo: t.pravidla[nejlepsiNaLadeni.poradi],
        presnostTest: formatPct(nejlepsiNaLadeni.presnost_test_2025_26),
        presnostVsichni: formatPct(vsichni.presnost_test_2025_26),
        zlepseni: formatPb(nejlepsiNaLadeni.presnost_test_2025_26 - vsichni.presnost_test_2025_26),
      }}
    >
      <Interpretation title={t.experiment.nadpis}>
        {t.experiment.odstavce.map((odstavec) => (
          <p key={odstavec}>{rich(odstavec, { testZakazniku: test.aktivnich_zakazniku })}</p>
        ))}
      </Interpretation>

      <Evidence title={t.populace.nadpis} sources={[{ fn: "getPopulace", file, sql: populaceSql }]}>
        <DataTable
          rows={populace}
          rowKey={(r) => r.rok}
          highlight={(r) => r.rok === 2025}
          columns={[
            {
              label: t.populace.sloupce.prechod,
              render: (r) => fill(r.rok === 2025 ? t.populace.prechodTest : t.populace.prechodLadeni, { od: r.rok, do: r.rok + 1 }),
            },
            { label: t.populace.sloupce.aktivnich, render: (r) => r.aktivnich_zakazniku, align: "right" },
            { label: t.populace.sloupce.zustalo, render: (r) => r.zustalo, align: "right" },
            { label: t.populace.sloupce.odeslo, render: (r) => r.odeslo, align: "right" },
            { label: t.populace.sloupce.podilOdchodu, render: (r) => formatPct(r.odeslo / r.aktivnich_zakazniku), align: "right" },
          ]}
        />
      </Evidence>

      <Evidence
        title={t.presnostPravidel.nadpis}
        description={t.presnostPravidel.popis}
        sources={[{ fn: "getVyhodnoceniPravidel", file, sql: vyhodnoceniPravidelSql }]}
      >
        <DataTable
          rows={vyhodnoceni}
          rowKey={(r) => r.poradi}
          highlight={(r) => r.poradi === nejlepsiNaLadeni.poradi}
          columns={[
            { label: t.presnostPravidel.sloupce.pravidlo, render: (r) => <span className="font-medium">{t.pravidla[r.poradi]}</span> },
            {
              label: t.presnostPravidel.sloupce.vyraz,
              render: (r) => <code className="font-mono text-xs">{pravidla[r.poradi]}</code>,
            },
            { label: t.presnostPravidel.sloupce.presnost2022, render: (r) => formatPct(r.presnost_2022_23), align: "right" },
            { label: t.presnostPravidel.sloupce.presnost2023, render: (r) => formatPct(r.presnost_2023_24), align: "right" },
            { label: t.presnostPravidel.sloupce.presnost2024, render: (r) => formatPct(r.presnost_2024_25), align: "right" },
            {
              label: t.presnostPravidel.sloupce.prumerLadeni,
              render: (r) => <strong>{formatPct(r.presnost_ladeni)}</strong>,
              align: "right",
            },
            { label: t.presnostPravidel.sloupce.test, render: (r) => formatPct(r.presnost_test_2025_26), align: "right" },
          ]}
        />
      </Evidence>

      <Interpretation title={t.vysledek.nadpis}>
        <p>
          {rich(t.vysledek.zvolene, {
            pravidlo: t.pravidla[nejlepsiNaLadeni.poradi],
            presnostLadeni: formatPct(nejlepsiNaLadeni.presnost_ladeni),
            presnostTest: formatPct(nejlepsiNaLadeni.presnost_test_2025_26),
            presnostVsichni: formatPct(vsichni.presnost_test_2025_26),
            zlepseni: formatPb(nejlepsiNaLadeni.presnost_test_2025_26 - vsichni.presnost_test_2025_26),
          })}
        </p>
        {nejlepsiNaTestu.poradi !== nejlepsiNaLadeni.poradi && (
          <p>
            {fill(t.vysledek.lepsiNaTestu, {
              pravidlo: t.pravidla[nejlepsiNaTestu.poradi],
              presnostTest: formatPct(nejlepsiNaTestu.presnost_test_2025_26),
            })}
          </p>
        )}
        {vybranePravidlo !== nejlepsiNaLadeni.poradi && (
          <p className="text-critical">{fill(t.vysledek.varovani, { pravidlo: t.pravidla[vybranePravidlo] })}</p>
        )}
      </Interpretation>
    </QuestionPage>
  );
}
