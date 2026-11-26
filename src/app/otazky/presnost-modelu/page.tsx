import { DataTable } from "@/components/data-table";
import { Evidence } from "@/components/evidence";
import { Interpretation, QuestionPage } from "@/components/question-page";
import { Stat, StatGrid } from "@/components/stat";
import { vybranePravidlo } from "@/lib/analyses/d8-predikce-zakazniku";
import {
  getMaticeZamen,
  getPredikce2027,
  getPrehlednutiOdchodci,
  getSeznamKObvolani,
  maticeZamenSql,
  predikce2027Sql,
  prehlednutiOdchodciSql,
  seznamKObvolaniSql,
} from "@/lib/analyses/d9-presnost-modelu";
import { formatMil, formatPb, formatPct } from "@/lib/format";

const file = "src/lib/analyses/d9-presnost-modelu.ts";

export default async function Page() {
  const [matice, prehlednuti, predikce2027, kObvolani] = await Promise.all([
    getMaticeZamen(),
    getPrehlednutiOdchodci(),
    getPredikce2027(),
    getSeznamKObvolani(),
  ]);
  const odesli = matice.predikce_odejde_odesel + matice.predikce_zustane_odesel;
  const presnostVsichni = (matice.predikce_zustane_zustal + matice.predikce_odejde_zustal) / matice.zakazniku;
  const presnost = (matice.predikce_odejde_odesel + matice.predikce_zustane_zustal) / matice.zakazniku;
  const presnostKladne =
    matice.predikce_odejde_odesel / (matice.predikce_odejde_odesel + matice.predikce_odejde_zustal);
  const uplnost = matice.predikce_odejde_odesel / odesli;
  const nejvetsiPrehlednuty = prehlednuti[0];
  const marze2027 = predikce2027.reduce((sum, row) => sum + row.marze_2026, 0);

  const radkyMatice = [
    { predikce: "Předpověď: odejde", odesel: matice.predikce_odejde_odesel, zustal: matice.predikce_odejde_zustal },
    { predikce: "Předpověď: zůstane", odesel: matice.predikce_zustane_odesel, zustal: matice.predikce_zustane_zustal },
  ];

  return (
    <QuestionPage slug="presnost-modelu">
      <Interpretation title="Nejdřív srovnávací základ">
        <p>
          Pravidlo „zůstanou všichni“ má na testu 2025→26 přesnost <strong>{formatPct(presnostVsichni)}</strong> – odešlo
          jen {odesli} z {matice.zakazniku} zákazníků. Pravidlo z otázky 8 („{vybranePravidlo.nazev}“) má{" "}
          {formatPct(presnost)}, tedy lepší jen o {formatPb(presnost - presnostVsichni)}. Vysoká přesnost tu nic
          neznamená: model, který neumí nic, má skoro stejnou. Proto „90 %“ samo o sobě neříká, jestli je model dobrý.
        </p>
      </Interpretation>

      <StatGrid>
        <Stat label="Přesnost „zůstanou všichni“" value={formatPct(presnostVsichni)} />
        <Stat label="Přesnost pravidla" value={formatPct(presnost)} />
        <Stat label="Přesnost kladné předpovědi" value={formatPct(presnostKladne)} note="z označených „odejde“ opravdu odešlo" />
        <Stat label="Úplnost" value={formatPct(uplnost)} note="kolik skutečných odchodů pravidlo zachytilo" />
      </StatGrid>

      <Evidence
        title="Matice záměn (test 2025→26, kladná třída = „odejde“)"
        sources={[{ fn: "getMaticeZamen", file, sql: maticeZamenSql }]}
      >
        <DataTable
          rows={radkyMatice}
          rowKey={(r) => r.predikce}
          columns={[
            { label: "", render: (r) => <span className="font-medium">{r.predikce}</span> },
            { label: "Skutečně odešel", render: (r) => r.odesel, align: "right" },
            { label: "Skutečně zůstal", render: (r) => r.zustal, align: "right" },
          ]}
        />
      </Evidence>

      <Evidence
        title="Obchodní pohled: co pravidlo zachytí a co přehlédne"
        description={
          <>
            Zachycení odchodci měli dohromady {formatMil(matice.marze_zachycenych_odchodcu)} MARZE, přehlédnutí{" "}
            {formatMil(matice.marze_prehlednutych_odchodcu)} – z toho sám {nejvetsiPrehlednuty.nazev}{" "}
            {formatMil(nejvetsiPrehlednuty.marze_2025)}. Pravidlo chytá jen drobné jednorázové zákazníky; velký odchod
            nepozná, protože velký zákazník má vždy hodně faktur a dlouhou historii.
          </>
        }
        sources={[{ fn: "getPrehlednutiOdchodci", file, sql: prehlednutiOdchodciSql }]}
      >
        <DataTable
          rows={prehlednuti}
          rowKey={(r) => r.nazev}
          columns={[
            { label: "Přehlédnutý odchodce", render: (r) => <span className="font-medium">{r.nazev}</span> },
            { label: "Tržby 2025", render: (r) => formatMil(r.trzby_2025), align: "right" },
            { label: "MARZE 2025", render: (r) => formatMil(r.marze_2025), align: "right" },
            { label: "Faktur 2025", render: (r) => r.faktur_2025, align: "right" },
            { label: "Aktivních let", render: (r) => r.aktivnich_roku, align: "right" },
          ]}
        />
      </Evidence>

      <Evidence
        title={`Předpověď na rok 2027: ${predikce2027.length} zákazníků označených „odejde“`}
        description={`Dohromady mají ${formatMil(marze2027)} MARZE 2026 – volat jim nemá obchodní smysl.`}
        sources={[{ fn: "getPredikce2027", file, sql: predikce2027Sql }]}
      >
        <DataTable
          rows={predikce2027}
          rowKey={(r) => r.nazev}
          columns={[
            { label: "Odběratel", render: (r) => r.nazev },
            { label: "Tržby 2026", render: (r) => formatMil(r.trzby_2026), align: "right" },
            { label: "MARZE 2026", render: (r) => formatMil(r.marze_2026), align: "right" },
            { label: "Faktur 2026", render: (r) => r.faktur_2026, align: "right" },
            { label: "Aktivních let", render: (r) => r.aktivnich_roku, align: "right" },
          ]}
        />
      </Evidence>

      <Evidence
        title="Koho obvolat: 20 hovorů podle hodnoty v sázce"
        description="Místo výstupu pravidla rozděluji kapacitu podle toho, kolik MARZE je v sázce: udržet největší, rozvinout největšího nového, zkusit získat zpět největšího odešlého a doplnit slábnoucími z otázky 4."
        sources={[{ fn: "getSeznamKObvolani", file, sql: seznamKObvolaniSql }]}
      >
        <DataTable
          rows={kObvolani}
          rowKey={(r) => r.nazev}
          columns={[
            { label: "#", render: (r) => kObvolani.indexOf(r) + 1, align: "right" },
            { label: "Odběratel", render: (r) => <span className="font-medium">{r.nazev}</span> },
            { label: "Proč volat", render: (r) => r.duvod },
            { label: "MARZE v sázce", render: (r) => formatMil(r.marze_v_sazce), align: "right" },
          ]}
        />
      </Evidence>
    </QuestionPage>
  );
}
