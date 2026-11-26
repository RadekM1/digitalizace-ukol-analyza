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
  type RocniUkazatel,
} from "@/lib/analyses/a1-zdravi-firmy";
import { formatInt, formatMil, formatPct } from "@/lib/format";

const file = "src/lib/analyses/a1-zdravi-firmy.ts";

const ukazatele: {
  nazev: string;
  proc: string;
  hodnota: (rok: RocniUkazatel) => number;
  format: (value: number) => string;
  vyssiJeLepsi: boolean;
}[] = [
  { nazev: "Tržby", proc: "Velikost firmy – kolik prodá.", hodnota: (r) => r.trzby, format: formatMil, vyssiJeLepsi: true },
  {
    nazev: "MARZE v Kč",
    proc: "Kolik firma skutečně vydělá po nákladech i obchodních podmínkách (OPN).",
    hodnota: (r) => r.marze,
    format: formatMil,
    vyssiJeLepsi: true,
  },
  {
    nazev: "MARZE %",
    proc: "Kvalita prodeje – kolik z každé koruny tržeb zůstane.",
    hodnota: (r) => r.marze_pct,
    format: formatPct,
    vyssiJeLepsi: true,
  },
  {
    nazev: "Aktivní zákazníci",
    proc: "Šíře základny – odběratelé s kladnými čistými tržbami v roce.",
    hodnota: (r) => r.aktivni_zakaznici,
    format: formatInt,
    vyssiJeLepsi: true,
  },
  {
    nazev: "Podíl top 10 zákazníků na MARZE",
    proc: "Závislost na několika odběratelích – čím vyšší, tím rizikovější.",
    hodnota: (r) => r.podil_top10_na_marzi,
    format: formatPct,
    vyssiJeLepsi: false,
  },
];

const relativniZmena = (od: number, na: number) => (na - od) / Math.abs(od);

const hodnoceni = (od: number, na: number, vyssiJeLepsi: boolean) => {
  const zmena = relativniZmena(od, na);
  if (Math.abs(zmena) < 0.01) return "stejné";
  return zmena > 0 === vyssiJeLepsi ? "lepší" : "horší";
};

const formatZmena = (od: number, na: number) => {
  const zmena = relativniZmena(od, na);
  return `${zmena >= 0 ? "+" : ""}${formatPct(zmena)}`;
};

export default async function Page() {
  const [roky, kontrola, opn] = await Promise.all([getRocniUkazatele(), getKontrolaVzorceMarze(), getMesicniOpn()]);
  const rok = (value: number) => roky.find((row) => row.rok === value)!;
  const [r2021, r2025, r2026] = [rok(2021), rok(2025), rok(2026)];
  const trzbyBezNadnarodnihoRetailu2021 = r2021.trzby - r2021.trzby_nadnarodni_retail;
  const opnLedenSrpen = opn.filter((row) => row.mesic <= 8);
  const rozsah = (values: number[]) => `${formatPct(Math.min(...values))} – ${formatPct(Math.max(...values))}`;

  return (
    <QuestionPage slug="zdravi-firmy">
      <Interpretation title="Odpověď">
        <p>
          Firma je v roce 2026 <strong>menší, ale ziskovější</strong>. Tržby klesly o{" "}
          {formatPct(-relativniZmena(r2021.trzby, r2026.trzby))} (z {formatMil(r2021.trzby)} na {formatMil(r2026.trzby)}{" "}
          Kč), MARZE % vzrostla z {formatPct(r2021.marze_pct)} na {formatPct(r2026.marze_pct)}, ale MARZE v korunách je o{" "}
          {formatPct(-relativniZmena(r2021.marze, r2026.marze))} nižší.
        </p>
        <p>
          Zúžila se zákaznická základna ({r2021.aktivni_zakaznici} → {r2026.aktivni_zakaznici} aktivních zákazníků) a
          vzrostla závislost na desítce největších odběratelů ({formatPct(r2021.podil_top10_na_marzi)} →{" "}
          {formatPct(r2026.podil_top10_na_marzi)} marže). Zdravější je tedy kvalita prodeje, ne velikost ani odolnost
          firmy. Bez nadnárodního retailu, který po roce 2021 zmizel (otázka 6), by tržby klesly jen o{" "}
          {formatPct(-relativniZmena(trzbyBezNadnarodnihoRetailu2021, r2026.trzby))}.
        </p>
      </Interpretation>

      <Evidence
        title="Volba marže: proč MARZE"
        description={
          <>
            Ziskovost jde z dat spočítat třemi způsoby a mezi lety 2025 a 2026 každý vypráví jiný příběh: hrubá marže
            klesá ({formatPct(r2025.hruba_marze_pct)} → {formatPct(r2026.hruba_marze_pct)}), MARZE i krycí příspěvek
            rostou. Volím MARZE – vzorec MARZE = TRZBY − NAKLADY − OPN v datech platí přesně (odchylka na{" "}
            {formatInt(kontrola.marze_nesedi)} z {formatInt(kontrola.radku)} řádků) a odečítá i OPN, které se mezi
            zákazníky velmi liší. Bez nich by vycházely špatně úlohy o zákaznících. Krycí příspěvek podle názvu pracuje
            jen s přímými náklady, a je proto optimistický. MARZE platí v celé aplikaci.
          </>
        }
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
            { key: "marze", label: "MARZE (tržby − náklady − OPN)" },
            { key: "hruba", label: "Hrubá marže (tržby − náklady)" },
            { key: "kryci", label: "Krycí příspěvek" },
          ]}
        />
        <DataTable
          rows={roky}
          rowKey={(r) => r.rok}
          highlight={(r) => r.rok === 2021 || r.rok === 2026}
          columns={[
            { label: "Rok", render: (r) => r.rok },
            { label: "MARZE %", render: (r) => formatPct(r.marze_pct), align: "right" },
            { label: "Hrubá marže %", render: (r) => formatPct(r.hruba_marze_pct), align: "right" },
            { label: "Krycí příspěvek %", render: (r) => formatPct(r.kryci_prispevek_pct), align: "right" },
            { label: "OPN % tržeb", render: (r) => formatPct(r.opn_pct), align: "right" },
          ]}
        />
      </Evidence>

      <Evidence
        title="Pět ukazatelů obchodního zdraví: 2021 vs 2026"
        sources={[{ fn: "getRocniUkazatele", file, sql: rocniUkazateleSql }]}
      >
        <DataTable
          rows={ukazatele}
          rowKey={(u) => u.nazev}
          columns={[
            { label: "Ukazatel", render: (u) => <span className="font-medium">{u.nazev}</span> },
            { label: "Proč a co ukazuje", render: (u) => <span className="text-secondary">{u.proc}</span> },
            { label: "2021", render: (u) => u.format(u.hodnota(r2021)), align: "right" },
            { label: "2026", render: (u) => u.format(u.hodnota(r2026)), align: "right" },
            { label: "Změna", render: (u) => formatZmena(u.hodnota(r2021), u.hodnota(r2026)), align: "right" },
            {
              label: "Hodnocení",
              render: (u) => <Verdict value={hodnoceni(u.hodnota(r2021), u.hodnota(r2026), u.vyssiJeLepsi)} />,
            },
          ]}
        />
      </Evidence>

      <Evidence
        title="Tržby podle let: co zmizelo"
        description="Propad tržeb po roce 2021 je téměř celý odchod nadnárodního retailu. Ostatní zákazníci drží tržby zhruba na stejné úrovni."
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
            { key: "ostatni", label: "Ostatní zákazníci" },
            { key: "nadnarodni", label: "Nadnárodní retail" },
          ]}
        />
        <DataTable
          rows={roky}
          rowKey={(r) => r.rok}
          columns={[
            { label: "Rok", render: (r) => r.rok },
            { label: "Tržby celkem", render: (r) => formatMil(r.trzby), align: "right" },
            { label: "Nadnárodní retail", render: (r) => formatMil(r.trzby_nadnarodni_retail), align: "right" },
            { label: "Ostatní zákazníci", render: (r) => formatMil(r.trzby - r.trzby_nadnarodni_retail), align: "right" },
            { label: "MARZE", render: (r) => formatMil(r.marze), align: "right" },
            { label: "Aktivní zákazníci", render: (r) => r.aktivni_zakaznici, align: "right" },
            { label: "Top 10 na MARZE", render: (r) => formatPct(r.podil_top10_na_marzi), align: "right" },
          ]}
        />
      </Evidence>

      <Evidence
        title="Výhrada: růst MARZE v roce 2026 stojí na nižších OPN"
        description={
          <>
            V lednu až srpnu 2026 byly OPN jen {rozsah(opnLedenSrpen.map((r) => r.opn_2026))} tržeb, ve stejném období
            roku 2025 {rozsah(opnLedenSrpen.map((r) => r.opn_2025))}. Od září jsou OPN zpět na úrovni roku 2025. Pokud
            nižší OPN nebyly trvalé rozhodnutí, část zlepšení MARZE v roce 2026 je jednorázová.
          </>
        }
        sources={[{ fn: "getMesicniOpn", file, sql: mesicniOpnSql }]}
      >
        <LineChart
          data={opn.map((r) => ({ mesic: String(r.mesic), opn_2025: r.opn_2025, opn_2026: r.opn_2026 }))}
          xKey="mesic"
          unit="pct"
          series={[
            { key: "opn_2025", label: "OPN 2025 (% tržeb)" },
            { key: "opn_2026", label: "OPN 2026 (% tržeb)" },
          ]}
        />
        <DataTable
          rows={opn}
          rowKey={(r) => r.mesic}
          columns={[
            { label: "Měsíc", render: (r) => r.mesic },
            { label: "OPN 2025", render: (r) => formatPct(r.opn_2025), align: "right" },
            { label: "OPN 2026", render: (r) => formatPct(r.opn_2026), align: "right" },
          ]}
        />
      </Evidence>

      <Interpretation title="Pro generálního ředitele">
        <p>
          Jsme menší a ziskovější firma: z koruny tržeb nám zůstává {formatPct(r2026.marze_pct)} místo{" "}
          {formatPct(r2021.marze_pct)}, ale v korunách vyděláváme o {formatPct(-relativniZmena(r2021.marze, r2026.marze))}{" "}
          méně než v roce 2021.
        </p>
        <p>
          Zhruba polovinu zlepšení marže nepřinesl lepší prodej, ale odchod nízkomaržového nadnárodního retailu po roce
          2021 (rozklad v otázce 2).
        </p>
        <p>
          Opíráme se o méně zákazníků – top 10 dnes dělá {formatPct(r2026.podil_top10_na_marzi)} marže – takže odchod
          jediného velkého odběratele bolí víc než dřív.
        </p>
      </Interpretation>
    </QuestionPage>
  );
}
