import { DataTable } from "@/components/data-table";
import { Evidence } from "@/components/evidence";
import { Interpretation, QuestionPage } from "@/components/question-page";
import { Stat, StatGrid } from "@/components/stat";
import {
  dopadOdchoduSql,
  getDopadOdchodu,
  getPribuzneNazvy,
  getVyvojOpnTopZakazniku,
  pribuzneNazvySql,
  vyvojOpnTopZakaznikuSql,
} from "@/lib/analyses/b3-odchod-zakaznika";
import { formatDate, formatMil, formatPct } from "@/lib/format";
import { fill, rich, texts } from "@/lib/texts";

const file = "src/lib/analyses/b3-odchod-zakaznika.ts";
const t = texts.otazky["odchod-zakaznika"];
const poradi = (value: number) => fill(texts.spolecne.poradi, { poradi: value });

export default async function Page() {
  const [dopad, vyvoj, pribuzne] = await Promise.all([getDopadOdchodu(), getVyvojOpnTopZakazniku(), getPribuzneNazvy()]);
  const nejvetsi = dopad[0];
  const nejvetsiPodleTrzeb = dopad.find((row) => row.poradi_dle_trzeb === 1);
  const vyvojNejvetsiho = vyvoj.filter((row) => row.nazev === nejvetsi.nazev);
  const vyvojDleTrzeb = vyvoj.filter((row) => row.nazev === nejvetsiPodleTrzeb?.nazev);

  return (
    <QuestionPage
      slug="odchod-zakaznika"
      shrnuti={{
        nazev: nejvetsi.nazev,
        marze: formatMil(nejvetsi.marze_2026),
        podilMarze: formatPct(nejvetsi.podil_na_marzi_firmy),
        trzby: formatMil(nejvetsi.trzby_2026),
        podilTrzeb: formatPct(nejvetsi.podil_na_trzbach_firmy),
        poradi: nejvetsi.poradi_dle_trzeb,
      }}
    >
      <Interpretation title={t.odpoved.nadpis}>
        <p>{rich(t.odpoved.nejvetsi, { nazev: nejvetsi.nazev, poradi: nejvetsi.poradi_dle_trzeb })}</p>
        <p>
          {fill(t.odpoved.stabilita, {
            marzePct: formatPct(nejvetsi.marze_pct),
            opnPct: formatPct(nejvetsi.opn_pct),
            vyvoj: vyvojNejvetsiho
              .map((row) => fill(t.odpoved.vyvojPolozka, { marze: formatMil(row.marze), rok: row.rok }))
              .join(texts.spolecne.carka),
          })}
        </p>
        {nejvetsiPodleTrzeb && nejvetsiPodleTrzeb.nazev !== nejvetsi.nazev && (
          <p>
            {fill(t.odpoved.nejvetsiPodleTrzeb, {
              nazev: nejvetsiPodleTrzeb.nazev,
              trzby: formatMil(nejvetsiPodleTrzeb.trzby_2026),
              marze: formatMil(nejvetsiPodleTrzeb.marze_2026),
              marze2025: formatMil(nejvetsiPodleTrzeb.marze_2025),
              vyvojOpn: vyvojDleTrzeb
                .map((row) => fill(t.odpoved.vyvojOpnPolozka, { opn: formatPct(row.opn_pct), rok: row.rok }))
                .join(texts.spolecne.carka),
            })}
          </p>
        )}
      </Interpretation>

      <StatGrid>
        <Stat
          label={t.ukazatele.ztraceneTrzby}
          value={formatMil(nejvetsi.trzby_2026)}
          note={fill(t.ukazatele.ztraceneTrzbyPoznamka, { podil: formatPct(nejvetsi.podil_na_trzbach_firmy) })}
        />
        <Stat label={t.ukazatele.ztracenaMarze} value={formatMil(nejvetsi.marze_2026)} />
        <Stat label={t.ukazatele.podilNaMarzi} value={formatPct(nejvetsi.podil_na_marzi_firmy)} />
        <Stat label={t.ukazatele.poradiPodleTrzeb} value={poradi(nejvetsi.poradi_dle_trzeb)} />
      </StatGrid>

      <Evidence
        title={t.top10.nadpis}
        description={t.top10.popis}
        sources={[{ fn: "getDopadOdchodu", file, sql: dopadOdchoduSql }]}
      >
        <DataTable
          rows={dopad}
          rowKey={(r) => r.nazev}
          highlight={(r) => r.nazev === nejvetsi.nazev}
          columns={[
            { label: t.top10.sloupce.odberatel, render: (r) => <span className="font-medium">{r.nazev}</span> },
            { label: t.top10.sloupce.skupina, render: (r) => r.skupina },
            { label: t.top10.sloupce.trzby2026, render: (r) => formatMil(r.trzby_2026), align: "right" },
            { label: t.top10.sloupce.poradiDleTrzeb, render: (r) => poradi(r.poradi_dle_trzeb), align: "right" },
            { label: t.top10.sloupce.marze2026, render: (r) => formatMil(r.marze_2026), align: "right" },
            { label: t.top10.sloupce.marzePct, render: (r) => formatPct(r.marze_pct), align: "right" },
            { label: t.top10.sloupce.opnPct, render: (r) => formatPct(r.opn_pct), align: "right" },
            { label: t.top10.sloupce.podilNaMarzi, render: (r) => formatPct(r.podil_na_marzi_firmy), align: "right" },
            { label: t.top10.sloupce.marze2024, render: (r) => formatMil(r.marze_2024), align: "right" },
            { label: t.top10.sloupce.marze2025, render: (r) => formatMil(r.marze_2025), align: "right" },
          ]}
        />
      </Evidence>

      <Evidence
        title={t.vyvoj.nadpis}
        description={t.vyvoj.popis}
        sources={[{ fn: "getVyvojOpnTopZakazniku", file, sql: vyvojOpnTopZakaznikuSql }]}
      >
        <DataTable
          rows={vyvoj}
          rowKey={(r) => `${r.nazev}-${r.rok}`}
          columns={[
            { label: t.vyvoj.sloupce.odberatel, render: (r) => r.nazev },
            { label: t.vyvoj.sloupce.rok, render: (r) => r.rok },
            { label: t.vyvoj.sloupce.trzby, render: (r) => formatMil(r.trzby), align: "right" },
            { label: t.vyvoj.sloupce.marze, render: (r) => formatMil(r.marze), align: "right" },
            { label: t.vyvoj.sloupce.marzePct, render: (r) => formatPct(r.marze_pct), align: "right" },
            { label: t.vyvoj.sloupce.opnPct, render: (r) => formatPct(r.opn_pct), align: "right" },
          ]}
        />
      </Evidence>

      <Evidence
        title={t.pribuzne.nadpis}
        description={t.pribuzne.popis}
        sources={[{ fn: "getPribuzneNazvy", file, sql: pribuzneNazvySql }]}
      >
        <DataTable
          rows={pribuzne}
          rowKey={(r) => r.nazev}
          columns={[
            { label: t.pribuzne.sloupce.odberatel, render: (r) => r.nazev },
            { label: t.pribuzne.sloupce.skupina, render: (r) => r.skupina },
            { label: t.pribuzne.sloupce.prvniNakup, render: (r) => formatDate(r.prvni_nakup), align: "right" },
            { label: t.pribuzne.sloupce.posledniNakup, render: (r) => formatDate(r.posledni_nakup), align: "right" },
            { label: t.pribuzne.sloupce.trzbyCelkem, render: (r) => formatMil(r.trzby_celkem), align: "right" },
          ]}
        />
      </Evidence>

      <Interpretation title={t.nevime.nadpis}>
        <ul className="list-disc pl-5">
          {t.nevime.body.map((bod) => (
            <li key={bod}>{bod}</li>
          ))}
        </ul>
      </Interpretation>
    </QuestionPage>
  );
}
