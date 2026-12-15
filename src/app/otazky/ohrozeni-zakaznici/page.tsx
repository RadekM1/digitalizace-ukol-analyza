import { DataTable } from "@/components/data-table";
import { Evidence } from "@/components/evidence";
import { Interpretation, QuestionPage } from "@/components/question-page";
import { Flag } from "@/components/stat";
import { getOhrozeniZakaznici, ohrozeniZakazniciSql, type OhrozenyZakaznik } from "@/lib/analyses/b4-ohrozeni-zakaznici";
import { formatDate, formatDecimal, formatMil } from "@/lib/format";
import { fill, rich, texts } from "@/lib/texts";

const file = "src/lib/analyses/b4-ohrozeni-zakaznici.ts";
const t = texts.otazky["ohrozeni-zakaznici"];

const kriteria: { kod: keyof typeof t.kriteria; splnuje: (row: OhrozenyZakaznik) => boolean }[] = [
  { kod: "A", splnuje: (r) => r.a_propad_trzeb },
  { kod: "B", splnuje: (r) => r.b_dlouho_nenakoupil },
  { kod: "C", splnuje: (r) => r.c_mene_objednavek },
  { kod: "D", splnuje: (r) => r.d_dlouhodoby_pokles },
];

export default async function Page() {
  const zakaznici = await getOhrozeniZakaznici();
  const jenB = zakaznici.filter((r) => r.b_dlouho_nenakoupil);
  const pomaluSlabnouci = zakaznici.filter(
    (r) => r.d_dlouhodoby_pokles && !r.a_propad_trzeb && !r.b_dlouho_nenakoupil && !r.c_mene_objednavek,
  );

  return (
    <QuestionPage
      slug="ohrozeni-zakaznici"
      shrnuti={{
        pocet: zakaznici.length,
        marzeVSazce: formatMil(zakaznici.reduce((sum, r) => sum + r.marze_2025, 0)),
      }}
    >
      <Interpretation title={t.definice.nadpis}>
        <p>{t.definice.uvod}</p>
        <ul className="list-none pl-0">
          {kriteria.map((k) => (
            <li key={k.kod}>{rich(t.definice.kriterium, { kod: k.kod, popis: t.kriteria[k.kod] })}</li>
          ))}
        </ul>
      </Interpretation>

      <Evidence
        title={fill(t.seznam.nadpis, { pocet: zakaznici.length })}
        description={t.seznam.popis}
        sources={[{ fn: "getOhrozeniZakaznici", file, sql: ohrozeniZakazniciSql }]}
      >
        <DataTable
          rows={zakaznici}
          rowKey={(r) => r.odber_id}
          columns={[
            { label: t.seznam.sloupce.odberatel, render: (r) => <span className="font-medium">{r.nazev}</span> },
            {
              label: t.seznam.sloupce.trzby,
              render: (r) => [r.trzby_2024, r.trzby_2025, r.trzby_2026].map(formatMil).join(texts.spolecne.sipka),
              align: "right",
            },
            { label: t.seznam.sloupce.marze2025, render: (r) => formatMil(r.marze_2025), align: "right" },
            { label: t.seznam.sloupce.posledniNakup, render: (r) => formatDate(r.posledni_nakup), align: "right" },
            {
              label: t.seznam.sloupce.obvyklyInterval,
              render: (r) => fill(t.seznam.dni, { dni: formatDecimal(r.obvykly_interval_dni) }),
              align: "right",
            },
            {
              label: t.seznam.sloupce.faktur,
              render: (r) => [r.faktur_2p_2025, r.faktur_2p_2026].join(texts.spolecne.sipka),
              align: "right",
            },
            ...kriteria.map((k) => ({ label: k.kod, render: (r: OhrozenyZakaznik) => <Flag on={k.splnuje(r)} /> })),
          ]}
        />
      </Evidence>

      <Evidence title={t.pocetPodleKriterii.nadpis} sources={[{ fn: "getOhrozeniZakaznici", file, sql: ohrozeniZakazniciSql }]}>
        <DataTable
          rows={kriteria}
          rowKey={(k) => k.kod}
          columns={[
            { label: t.pocetPodleKriterii.sloupce.kriterium, render: (k) => <span className="font-medium">{k.kod}</span> },
            { label: t.pocetPodleKriterii.sloupce.popis, render: (k) => t.kriteria[k.kod] },
            { label: t.pocetPodleKriterii.sloupce.zakazniku, render: (k) => zakaznici.filter(k.splnuje).length, align: "right" },
            {
              label: t.pocetPodleKriterii.sloupce.marzeVSazce,
              render: (k) => formatMil(zakaznici.filter(k.splnuje).reduce((sum, r) => sum + r.marze_2025, 0)),
              align: "right",
            },
          ]}
        />
      </Evidence>

      <Interpretation title={t.jinaDefinice.nadpis}>
        <p>
          {fill(t.jinaDefinice.text, {
            pocetB: jenB.length,
            nazvyB: jenB.map((r) => r.nazev).join(texts.spolecne.carka),
            pocetSlabnoucich: pomaluSlabnouci.length,
            prikladySlabnoucich: pomaluSlabnouci
              .slice(0, 2)
              .map((r) => r.nazev)
              .join(t.jinaDefinice.nebo),
            interval: formatDecimal(pomaluSlabnouci[0]?.obvykly_interval_dni ?? null),
          })}
        </p>
      </Interpretation>
    </QuestionPage>
  );
}
