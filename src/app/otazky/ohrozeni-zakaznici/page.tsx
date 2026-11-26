import { DataTable } from "@/components/data-table";
import { Evidence } from "@/components/evidence";
import { Interpretation, QuestionPage } from "@/components/question-page";
import { Flag } from "@/components/stat";
import { getOhrozeniZakaznici, ohrozeniZakazniciSql, type OhrozenyZakaznik } from "@/lib/analyses/b4-ohrozeni-zakaznici";
import { formatDate, formatDecimal, formatMil } from "@/lib/format";

const file = "src/lib/analyses/b4-ohrozeni-zakaznici.ts";

const kriteria: { kod: string; popis: string; splnuje: (row: OhrozenyZakaznik) => boolean }[] = [
  { kod: "A", popis: "tržby 2026 jsou pod 60 % tržeb 2025", splnuje: (r) => r.a_propad_trzeb },
  {
    kod: "B",
    popis: "nenakoupil přes 90 dní a zároveň déle než trojnásobek svého obvyklého intervalu mezi nákupy",
    splnuje: (r) => r.b_dlouho_nenakoupil,
  },
  {
    kod: "C",
    popis: "faktur ve 2. pololetí 2026 je méně než polovina proti 2. pololetí 2025",
    splnuje: (r) => r.c_mene_objednavek,
  },
  {
    kod: "D",
    popis: "tržby klesají dva roky po sobě a v roce 2026 jsou pod 70 % roku 2024",
    splnuje: (r) => r.d_dlouhodoby_pokles,
  },
];

export default async function Page() {
  const zakaznici = await getOhrozeniZakaznici();
  const jenB = zakaznici.filter((r) => r.b_dlouho_nenakoupil);
  const pomaluSlabnouci = zakaznici.filter(
    (r) => r.d_dlouhodoby_pokles && !r.a_propad_trzeb && !r.b_dlouho_nenakoupil && !r.c_mene_objednavek,
  );

  return (
    <QuestionPage slug="ohrozeni-zakaznici">
      <Interpretation title="Definice ohroženého zákazníka">
        <p>
          Za ohroženého považuji odběratele, který v roce 2025 nakoupil aspoň za 100 tis. Kč (je o co přijít) a splňuje
          aspoň jedno z kritérií. „Dnešek“ je 31. 12. 2026. Pořadí je podle MARZE 2025 – podle toho, co je v sázce.
        </p>
        <ul className="list-none pl-0">
          {kriteria.map((k) => (
            <li key={k.kod}>
              <strong>{k.kod}:</strong> {k.popis}
            </li>
          ))}
        </ul>
      </Interpretation>

      <Evidence
        title={`Seznam k prověření (${zakaznici.length} odběratelů)`}
        description="✔ = kritérium splněno. Obvyklý interval je medián dní mezi po sobě jdoucími nákupními dny za celé období."
        sources={[{ fn: "getOhrozeniZakaznici", file, sql: ohrozeniZakazniciSql }]}
      >
        <DataTable
          rows={zakaznici}
          rowKey={(r) => r.odber_id}
          columns={[
            { label: "Odběratel", render: (r) => <span className="font-medium">{r.nazev}</span> },
            {
              label: "Tržby 24 → 25 → 26",
              render: (r) => [r.trzby_2024, r.trzby_2025, r.trzby_2026].map(formatMil).join(" → "),
              align: "right",
            },
            { label: "MARZE 2025", render: (r) => formatMil(r.marze_2025), align: "right" },
            { label: "Poslední nákup", render: (r) => formatDate(r.posledni_nakup), align: "right" },
            { label: "Obvyklý interval", render: (r) => `${formatDecimal(r.obvykly_interval_dni)} d`, align: "right" },
            { label: "Faktur 2. pol. 25 → 26", render: (r) => `${r.faktur_2p_2025} → ${r.faktur_2p_2026}`, align: "right" },
            ...kriteria.map((k) => ({ label: k.kod, render: (r: OhrozenyZakaznik) => <Flag on={k.splnuje(r)} /> })),
          ]}
        />
      </Evidence>

      <Evidence
        title="Kolik zákazníků zachytí jednotlivá kritéria"
        sources={[{ fn: "getOhrozeniZakaznici", file, sql: ohrozeniZakazniciSql }]}
      >
        <DataTable
          rows={kriteria}
          rowKey={(k) => k.kod}
          columns={[
            { label: "Kritérium", render: (k) => <span className="font-medium">{k.kod}</span> },
            { label: "Popis", render: (k) => k.popis },
            { label: "Zákazníků", render: (k) => zakaznici.filter(k.splnuje).length, align: "right" },
            {
              label: "MARZE 2025 v sázce",
              render: (k) => formatMil(zakaznici.filter(k.splnuje).reduce((sum, r) => sum + r.marze_2025, 0)),
              align: "right",
            },
          ]}
        />
      </Evidence>

      <Interpretation title="Jak by se seznam změnil s jinou definicí">
        <p>
          Kdybych definici postavil jen na době od posledního nákupu (kritérium B), zbylo by {jenB.length} zákazníků (
          {jenB.map((r) => r.nazev).join(", ")}) a zmizelo by {pomaluSlabnouci.length} pomalu slábnoucích odběratelů jako{" "}
          {pomaluSlabnouci
            .slice(0, 2)
            .map((r) => r.nazev)
            .join(" nebo ")}
          , kteří nakupují pravidelně (obvyklý interval {formatDecimal(pomaluSlabnouci[0]?.obvykly_interval_dni ?? null)} dní),
          ale meziročně ubírají.
        </p>
      </Interpretation>
    </QuestionPage>
  );
}
