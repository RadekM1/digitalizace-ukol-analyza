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

const file = "src/lib/analyses/b3-odchod-zakaznika.ts";

export default async function Page() {
  const [dopad, vyvoj, pribuzne] = await Promise.all([getDopadOdchodu(), getVyvojOpnTopZakazniku(), getPribuzneNazvy()]);
  const nejvetsi = dopad[0];
  const nejvetsiPodleTrzeb = dopad.find((row) => row.poradi_dle_trzeb === 1);
  const vyvojNejvetsiho = vyvoj.filter((row) => row.nazev === nejvetsi.nazev);
  const vyvojDleTrzeb = vyvoj.filter((row) => row.nazev === nejvetsiPodleTrzeb?.nazev);

  return (
    <QuestionPage slug="odchod-zakaznika">
      <Interpretation title="Odpověď">
        <p>
          Nejvíc by bolel odchod <strong>{nejvetsi.nazev}</strong>, přestože je podle tržeb až {nejvetsi.poradi_dle_trzeb}.
          v pořadí. Ekonomický dopad měřím ztracenou MARZE – tedy tím, co firma na zákazníkovi skutečně vydělá po
          nákladech i OPN, ne tržbami.
        </p>
        <p>
          Marže zákazníka je {formatPct(nejvetsi.marze_pct)} a OPN jen {formatPct(nejvetsi.opn_pct)} tržeb. Je stabilní:
          MARZE {vyvojNejvetsiho.map((row) => `${formatMil(row.marze)} (${row.rok})`).join(", ")}.
        </p>
        {nejvetsiPodleTrzeb && nejvetsiPodleTrzeb.nazev !== nejvetsi.nazev && (
          <p>
            Největší odběratel podle tržeb, {nejvetsiPodleTrzeb.nazev}, má víc tržeb ({formatMil(nejvetsiPodleTrzeb.trzby_2026)}
            ), ale nižší MARZE ({formatMil(nejvetsiPodleTrzeb.marze_2026)}). Ještě v roce 2025 měl{" "}
            {formatMil(nejvetsiPodleTrzeb.marze_2025)}; skok v roce 2026 přišel s poklesem OPN (
            {vyvojDleTrzeb.map((row) => `${formatPct(row.opn_pct)} v ${row.rok}`).join(", ")}). Jeho marže tedy stojí na
            podmínkách, které se můžou vrátit.
          </p>
        )}
      </Interpretation>

      <StatGrid>
        <Stat label="Ztracené tržby (2026)" value={formatMil(nejvetsi.trzby_2026)} note={`${formatPct(nejvetsi.podil_na_trzbach_firmy)} tržeb firmy`} />
        <Stat label="Ztracená MARZE (2026)" value={formatMil(nejvetsi.marze_2026)} />
        <Stat label="Podíl na MARZE firmy" value={formatPct(nejvetsi.podil_na_marzi_firmy)} />
        <Stat label="Pořadí podle tržeb" value={`${nejvetsi.poradi_dle_trzeb}.`} />
      </StatGrid>

      <Evidence
        title="Top 10 odběratelů podle MARZE 2026"
        description="Seřazeno podle toho, co by firma odchodem ztratila. Pořadí podle tržeb ukazuje, že největší tržby nejsou největší dopad."
        sources={[{ fn: "getDopadOdchodu", file, sql: dopadOdchoduSql }]}
      >
        <DataTable
          rows={dopad}
          rowKey={(r) => r.nazev}
          highlight={(r) => r.nazev === nejvetsi.nazev}
          columns={[
            { label: "Odběratel", render: (r) => <span className="font-medium">{r.nazev}</span> },
            { label: "Skupina", render: (r) => r.skupina },
            { label: "Tržby 2026", render: (r) => formatMil(r.trzby_2026), align: "right" },
            { label: "Pořadí dle tržeb", render: (r) => `${r.poradi_dle_trzeb}.`, align: "right" },
            { label: "MARZE 2026", render: (r) => formatMil(r.marze_2026), align: "right" },
            { label: "MARZE %", render: (r) => formatPct(r.marze_pct), align: "right" },
            { label: "OPN %", render: (r) => formatPct(r.opn_pct), align: "right" },
            { label: "Podíl na MARZE firmy", render: (r) => formatPct(r.podil_na_marzi_firmy), align: "right" },
            { label: "MARZE 2024", render: (r) => formatMil(r.marze_2024), align: "right" },
            { label: "MARZE 2025", render: (r) => formatMil(r.marze_2025), align: "right" },
          ]}
        />
      </Evidence>

      <Evidence
        title="Vývoj tří největších podle MARZE 2026"
        description="Stabilita marže a OPN v letech 2024–2026. Kde marže skočila jen díky nižším OPN, je dopad odchodu méně jistý."
        sources={[{ fn: "getVyvojOpnTopZakazniku", file, sql: vyvojOpnTopZakaznikuSql }]}
      >
        <DataTable
          rows={vyvoj}
          rowKey={(r) => `${r.nazev}-${r.rok}`}
          columns={[
            { label: "Odběratel", render: (r) => r.nazev },
            { label: "Rok", render: (r) => r.rok },
            { label: "Tržby", render: (r) => formatMil(r.trzby), align: "right" },
            { label: "MARZE", render: (r) => formatMil(r.marze), align: "right" },
            { label: "MARZE %", render: (r) => formatPct(r.marze_pct), align: "right" },
            { label: "OPN %", render: (r) => formatPct(r.opn_pct), align: "right" },
          ]}
        />
      </Evidence>

      <Evidence
        title="Podobně pojmenované firmy"
        description="Odběratelé se stejným prvním slovem v názvu. Shoda jmen sama o sobě vazbu nedokazuje."
        sources={[{ fn: "getPribuzneNazvy", file, sql: pribuzneNazvySql }]}
      >
        <DataTable
          rows={pribuzne}
          rowKey={(r) => r.nazev}
          columns={[
            { label: "Odběratel", render: (r) => r.nazev },
            { label: "Skupina", render: (r) => r.skupina },
            { label: "První nákup", render: (r) => formatDate(r.prvni_nakup), align: "right" },
            { label: "Poslední nákup", render: (r) => formatDate(r.posledni_nakup), align: "right" },
            { label: "Tržby 2021–2026", render: (r) => formatMil(r.trzby_celkem), align: "right" },
          ]}
        />
      </Evidence>

      <Interpretation title="Co z těchto dat zjistit nedokážeme">
        <ul className="list-disc pl-5">
          <li>Jestli by jeho odběratelé přešli k jinému našemu velkoobchodu – část tržeb by se mohla vrátit jinudy.</li>
          <li>
            Kolik nákladů v NAKLADY je fixních. Pokud část, skutečná ztráta je vyšší než ztracená MARZE, protože fixní
            náklady zůstanou.
          </li>
          <li>Smluvní a platební podmínky, výpovědní lhůty ani to, proč by odešel.</li>
          <li>Jestli spolu souvisí podobně pojmenované firmy – data obsahují jen shodu jmen, vazbu neověřují.</li>
        </ul>
      </Interpretation>
    </QuestionPage>
  );
}
