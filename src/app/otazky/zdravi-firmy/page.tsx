import { BarChart, LineChart } from "@/components/charts";
import { DataTable } from "@/components/data-table";
import { Evidence } from "@/components/evidence";
import { Interpretation, QuestionPage } from "@/components/question-page";
import { Verdict } from "@/components/stat";
import {
  getKontrolaVzorceMarze,
  getMesicniOpn,
  getRocniUkazatele,
  kontrolaVzorceMarzeSql,
  mesicniOpnSql,
  rocniUkazateleSql,
} from "@/lib/analyses/a1-zdravi-firmy";
import { formatInt, formatMil, formatPct } from "@/lib/format";
import { fill, rich, texts } from "@/lib/texts";
import { formatZmena, hodnoceni, ukazatele, zdraviFirmy } from "@/lib/zdravi-firmy";

const file = "src/lib/analyses/a1-zdravi-firmy.ts";
const t = texts.otazky["zdravi-firmy"];

export default async function Page() {
  const [roky, kontrola, opn] = await Promise.all([getRocniUkazatele(), getKontrolaVzorceMarze(), getMesicniOpn()]);
  const { r2021, r2025, r2026, hodnoty } = zdraviFirmy(roky);
  const opnLedenSrpen = opn.filter((row) => row.mesic <= 8);
  const rozsah = (values: number[]) =>
    fill(texts.spolecne.rozsah, { od: formatPct(Math.min(...values)), do: formatPct(Math.max(...values)) });
  const hodnoceniUkazatelu = ukazatele.map((u) => hodnoceni(u.hodnota(r2021), u.hodnota(r2026), u.vyssiJeLepsi));
  const pocet = (value: string) => hodnoceniUkazatelu.filter((h) => h === value).length;

  return (
    <QuestionPage
      slug="zdravi-firmy"
      shrnuti={{
        ...hodnoty,
        pocetLepsich: pocet("lepsi"),
        pocetHorsich: pocet("horsi"),
        pocetStejnych: pocet("stejne"),
        radku: formatInt(kontrola.radku),
        nesedi: formatInt(kontrola.marze_nesedi),
        bezMarze: formatInt(kontrola.bez_marze),
      }}
    >
      <Interpretation title={t.odpoved.nadpis}>
        {t.odpoved.odstavce.map((odstavec) => (
          <p key={odstavec}>{rich(odstavec, hodnoty)}</p>
        ))}
      </Interpretation>

      <Evidence
        title={t.volbaMarze.nadpis}
        description={fill(t.volbaMarze.popis, {
          hruba2025: formatPct(r2025.hruba_marze_pct),
          hruba2026: formatPct(r2026.hruba_marze_pct),
          nesedi: formatInt(kontrola.marze_nesedi),
          radku: formatInt(kontrola.radku),
        })}
        sources={[
          { fn: "getRocniUkazatele", file, sql: rocniUkazateleSql },
          { fn: "getKontrolaVzorceMarze", file, sql: kontrolaVzorceMarzeSql },
        ]}
      >
        <LineChart
          data={roky.map((r) => ({
            rok: String(r.rok),
            hruba: r.hruba_marze_pct,
            marze: r.marze_pct,
            kryci: r.kryci_prispevek_pct,
          }))}
          xKey="rok"
          unit="pct"
          series={[
            { key: "marze", label: t.volbaMarze.serie.marze },
            { key: "hruba", label: t.volbaMarze.serie.hruba },
            { key: "kryci", label: t.volbaMarze.serie.kryci },
          ]}
        />
        <DataTable
          rows={roky}
          rowKey={(r) => r.rok}
          highlight={(r) => r.rok === 2021 || r.rok === 2026}
          columns={[
            { label: t.volbaMarze.sloupce.rok, render: (r) => r.rok },
            { label: t.volbaMarze.sloupce.marzePct, render: (r) => formatPct(r.marze_pct), align: "right" },
            { label: t.volbaMarze.sloupce.hrubaMarzePct, render: (r) => formatPct(r.hruba_marze_pct), align: "right" },
            { label: t.volbaMarze.sloupce.kryciPrispevekPct, render: (r) => formatPct(r.kryci_prispevek_pct), align: "right" },
            { label: t.volbaMarze.sloupce.opnPct, render: (r) => formatPct(r.opn_pct), align: "right" },
          ]}
        />
      </Evidence>

      <Evidence title={t.ukazatele.nadpis} sources={[{ fn: "getRocniUkazatele", file, sql: rocniUkazateleSql }]}>
        <DataTable
          rows={ukazatele}
          rowKey={(u) => u.nazev}
          columns={[
            { label: t.ukazatele.sloupce.ukazatel, render: (u) => <span className="font-medium">{u.nazev}</span> },
            { label: t.ukazatele.sloupce.proc, render: (u) => <span className="text-secondary">{u.proc}</span> },
            { label: t.ukazatele.sloupce.rok2021, render: (u) => u.format(u.hodnota(r2021)), align: "right" },
            { label: t.ukazatele.sloupce.rok2026, render: (u) => u.format(u.hodnota(r2026)), align: "right" },
            { label: t.ukazatele.sloupce.zmena, render: (u) => formatZmena(u.hodnota(r2021), u.hodnota(r2026)), align: "right" },
            {
              label: t.ukazatele.sloupce.hodnoceni,
              render: (u) => <Verdict value={hodnoceni(u.hodnota(r2021), u.hodnota(r2026), u.vyssiJeLepsi)} />,
            },
          ]}
        />
      </Evidence>

      <Evidence
        title={t.trzbyPodleLet.nadpis}
        description={t.trzbyPodleLet.popis}
        sources={[{ fn: "getRocniUkazatele", file, sql: rocniUkazateleSql }]}
      >
        <BarChart
          stacked
          data={roky.map((r) => ({
            rok: String(r.rok),
            ostatni: r.trzby - r.trzby_nadnarodni_retail,
            nadnarodni: r.trzby_nadnarodni_retail,
          }))}
          xKey="rok"
          unit="mil"
          series={[
            { key: "ostatni", label: t.trzbyPodleLet.serie.ostatni },
            { key: "nadnarodni", label: t.trzbyPodleLet.serie.nadnarodni },
          ]}
        />
        <DataTable
          rows={roky}
          rowKey={(r) => r.rok}
          columns={[
            { label: t.trzbyPodleLet.sloupce.rok, render: (r) => r.rok },
            { label: t.trzbyPodleLet.sloupce.trzbyCelkem, render: (r) => formatMil(r.trzby), align: "right" },
            { label: t.trzbyPodleLet.sloupce.nadnarodniRetail, render: (r) => formatMil(r.trzby_nadnarodni_retail), align: "right" },
            {
              label: t.trzbyPodleLet.sloupce.ostatniZakaznici,
              render: (r) => formatMil(r.trzby - r.trzby_nadnarodni_retail),
              align: "right",
            },
            { label: t.trzbyPodleLet.sloupce.marze, render: (r) => formatMil(r.marze), align: "right" },
            { label: t.trzbyPodleLet.sloupce.aktivniZakaznici, render: (r) => r.aktivni_zakaznici, align: "right" },
            { label: t.trzbyPodleLet.sloupce.top10, render: (r) => formatPct(r.podil_top10_na_marzi), align: "right" },
          ]}
        />
      </Evidence>

      <Evidence
        title={t.vyhradaOpn.nadpis}
        description={fill(t.vyhradaOpn.popis, {
          rozsah2026: rozsah(opnLedenSrpen.map((r) => r.opn_2026)),
          rozsah2025: rozsah(opnLedenSrpen.map((r) => r.opn_2025)),
        })}
        sources={[{ fn: "getMesicniOpn", file, sql: mesicniOpnSql }]}
      >
        <LineChart
          data={opn.map((r) => ({ mesic: String(r.mesic), opn_2025: r.opn_2025, opn_2026: r.opn_2026 }))}
          xKey="mesic"
          unit="pct"
          series={[
            { key: "opn_2025", label: t.vyhradaOpn.serie.opn2025 },
            { key: "opn_2026", label: t.vyhradaOpn.serie.opn2026 },
          ]}
        />
        <DataTable
          rows={opn}
          rowKey={(r) => r.mesic}
          columns={[
            { label: t.vyhradaOpn.sloupce.mesic, render: (r) => r.mesic },
            { label: t.vyhradaOpn.sloupce.opn2025, render: (r) => formatPct(r.opn_2025), align: "right" },
            { label: t.vyhradaOpn.sloupce.opn2026, render: (r) => formatPct(r.opn_2026), align: "right" },
          ]}
        />
      </Evidence>

      <Interpretation title={t.proReditele.nadpis}>
        {t.proReditele.odstavce.map((odstavec) => (
          <p key={odstavec}>{rich(odstavec, hodnoty)}</p>
        ))}
      </Interpretation>
    </QuestionPage>
  );
}
