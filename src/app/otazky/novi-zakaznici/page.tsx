import { DataTable } from "@/components/data-table";
import { Evidence } from "@/components/evidence";
import { Interpretation, QuestionPage } from "@/components/question-page";
import {
  getKohorty,
  getNahradaOdchodu,
  getSrovnaniSkupin,
  kohortySql,
  nahradaOdchoduSql,
  srovnaniSkupinSql,
} from "@/lib/analyses/b5-novi-zakaznici";
import { formatDecimal, formatInt, formatMil, formatPct } from "@/lib/format";

const file = "src/lib/analyses/b5-novi-zakaznici.ts";

export default async function Page() {
  const [kohorty, skupiny, nahrada] = await Promise.all([getKohorty(), getSrovnaniSkupin(), getNahradaOdchodu()]);
  const [, novi2026, novi2022, odesli] = skupiny;
  const pozdejsiKohorty = kohorty.filter((k) => k.prvni_rok >= 2022);
  const zakaznikuOd2022 = pozdejsiKohorty.reduce((sum, k) => sum + k.zakazniku, 0);
  const marzeNoveho = nahrada.novy_marze_2026 / nahrada.novy_trzby_2026;
  const marzeOdeslelo = nahrada.odesly_marze_2025 / nahrada.odesly_trzby_2025;

  const srovnani = [
    { ukazatel: "Rok", odesly: "2025 (poslední celý)", novy: "2026 (první)" },
    { ukazatel: "Tržby", odesly: formatMil(nahrada.odesly_trzby_2025), novy: formatMil(nahrada.novy_trzby_2026) },
    { ukazatel: "MARZE", odesly: formatMil(nahrada.odesly_marze_2025), novy: formatMil(nahrada.novy_marze_2026) },
    { ukazatel: "MARZE %", odesly: formatPct(marzeOdeslelo), novy: formatPct(marzeNoveho) },
    { ukazatel: "Faktur", odesly: formatInt(nahrada.odesly_faktur_2025), novy: formatInt(nahrada.novy_faktur_2026) },
  ];

  return (
    <QuestionPage slug="novi-zakaznici">
      <Interpretation title="Odpověď">
        <p>
          Data začínají rokem 2021, takže „dlouholetý“ znamená nejvýš „aktivní už v roce 2021“. Definice nového zákazníka
          mění výsledek zásadně: <strong>nový = první nákup v roce 2026</strong> dává {novi2026.pocet} zákazníků s{" "}
          {formatMil(novi2026.trzby)} tržeb, <strong>nový = první nákup 2022–2026</strong> dává {zakaznikuOd2022}{" "}
          zákazníků, z nichž v roce 2026 nakupuje jen {novi2022.pocet} (medián {formatDecimal(novi2022.median_faktur)}{" "}
          faktury za rok).
        </p>
        <p>
          Volím první definici, protože jen ta zachytí, kdo letos opravdu přibyl. Kvalitativně noví zákazníci odcházející{" "}
          <strong>nenahrazují</strong>: mají marži {formatPct(novi2026.marze_pct)}, odešlí měli{" "}
          {formatPct(odesli.marze_pct)}. {nahrada.novy_nazev} nahradil {formatPct(nahrada.novy_trzby_2026 / nahrada.odesly_trzby_2025)}{" "}
          tržeb odešlého {nahrada.odesly_nazev}, ale jen {formatPct(nahrada.novy_marze_2026 / nahrada.odesly_marze_2025)} jeho
          marže.
        </p>
        <p>
          Kupuje z velké části stejný sortiment ({nahrada.shodnych_polozek} shodných položek,{" "}
          {formatPct(nahrada.podil_trzeb_na_shodnych)} jeho tržeb), ale za ceny o{" "}
          {formatPct(-nahrada.cenovy_rozdil)} nižší. Že jde o přesun téhož obchodu k levnějšímu odběrateli, je moje
          hypotéza – data ji podporují, ale nedokazují.
        </p>
      </Interpretation>

      <Evidence
        title="Kohorty podle roku prvního nákupu"
        description="Kolik zákazníků poprvé nakoupilo v daném roce a kolik z nich je aktivních (čisté tržby > 0) v roce 2026. Většina „nových“ z let 2022–2025 jsou jednorázoví drobní zákazníci."
        sources={[{ fn: "getKohorty", file, sql: kohortySql }]}
      >
        <DataTable
          rows={kohorty}
          rowKey={(k) => k.prvni_rok}
          columns={[
            { label: "Rok prvního nákupu", render: (k) => k.prvni_rok },
            { label: "Zákazníků", render: (k) => k.zakazniku, align: "right" },
            { label: "Aktivních 2026", render: (k) => k.aktivnich_2026, align: "right" },
            { label: "Tržby 2026", render: (k) => formatMil(k.trzby_2026), align: "right" },
          ]}
        />
      </Evidence>

      <Evidence
        title="Srovnání skupin: velikost, marže, nákupní aktivita"
        sources={[{ fn: "getSrovnaniSkupin", file, sql: srovnaniSkupinSql }]}
      >
        <DataTable
          rows={skupiny}
          rowKey={(s) => s.skupina}
          highlight={(s) => s === novi2026}
          columns={[
            { label: "Skupina", render: (s) => <span className="font-medium">{s.skupina}</span> },
            { label: "Počet", render: (s) => s.pocet, align: "right" },
            { label: "Tržby", render: (s) => formatMil(s.trzby), align: "right" },
            { label: "MARZE %", render: (s) => formatPct(s.marze_pct), align: "right" },
            { label: "Medián faktur", render: (s) => formatDecimal(s.median_faktur), align: "right" },
            { label: "Medián tržeb", render: (s) => formatMil(s.median_trzeb), align: "right" },
          ]}
        />
      </Evidence>

      <Evidence
        title={`Největší nový vs. největší odešlý: ${nahrada.novy_nazev} a ${nahrada.odesly_nazev}`}
        description={`Shodné položky = položky, které nový zákazník koupil v roce 2026 a odešlý v roce 2025. Cenový rozdíl porovnává tržby nového zákazníka se stejným množstvím za ceny odešlého: ${formatPct(nahrada.cenovy_rozdil)}.`}
        sources={[{ fn: "getNahradaOdchodu", file, sql: nahradaOdchoduSql }]}
      >
        <DataTable
          rows={srovnani}
          rowKey={(r) => r.ukazatel}
          columns={[
            { label: "", render: (r) => <span className="font-medium">{r.ukazatel}</span> },
            { label: `Odešlý: ${nahrada.odesly_nazev}`, render: (r) => r.odesly, align: "right" },
            { label: `Nový: ${nahrada.novy_nazev}`, render: (r) => r.novy, align: "right" },
          ]}
        />
      </Evidence>
    </QuestionPage>
  );
}
