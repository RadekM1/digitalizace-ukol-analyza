import { DataTable } from "@/components/data-table";
import { Evidence } from "@/components/evidence";
import { Interpretation, QuestionPage } from "@/components/question-page";
import { Stat, StatGrid } from "@/components/stat";
import {
  dobropisyPodleRokuSql,
  getDobropisyPodleRoku,
  getNejvetsiRadky,
  getStornovanaDvojice,
  nejvetsiRadkySql,
  stornovanaDvojiceSql,
} from "@/lib/analyses/e10-klamave-cislo";
import { formatDate, formatDecimal, formatInt, formatMil, formatMilPrecise, formatPct } from "@/lib/format";

const file = "src/lib/analyses/e10-klamave-cislo.ts";

export default async function Page() {
  const [roky, dvojice, nejvetsi] = await Promise.all([getDobropisyPodleRoku(), getStornovanaDvojice(), getNejvetsiRadky()]);
  const rok = (value: number) => roky.find((row) => row.rok === value)!;
  const [r2025, r2026] = [rok(2025), rok(2026)];
  const dobropisyBezStorna = (r: (typeof roky)[number]) => r.dobropisy - r.storno_dobropisy;
  const fakturaceBezStorna = (r: (typeof roky)[number]) => r.hruba_fakturace - r.stornovana_fakturace;
  const podilBezStorna = (r: (typeof roky)[number]) => -dobropisyBezStorna(r) / fakturaceBezStorna(r);
  const [faktura, dobropis] = [dvojice.find((r) => r.castka > 0), dvojice.find((r) => r.castka < 0)];
  const dalsiNejvetsi = nejvetsi.find((r) => !dvojice.some((d) => d.doklad === r.doklad));

  return (
    <QuestionPage slug="klamave-cislo">
      <Interpretation title="Zavádějící tvrzení">
        <p className="text-lg">„V roce 2026 explodovaly dobropisy. Máme problém s reklamacemi.“</p>
      </Interpretation>

      <StatGrid>
        <Stat label="Dobropisy 2026" value={formatMil(r2026.dobropisy)} note={`v roce 2025 ${formatMil(r2025.dobropisy)}`} />
        <Stat label="Dobropisy / čisté tržby 2026" value={formatPct(-r2026.dobropisy / r2026.ciste_trzby)} />
        <Stat label="Z toho jediná stornovaná dvojice" value={formatMil(r2026.storno_dobropisy)} />
        <Stat label="Dobropisy 2026 bez storna" value={formatMil(dobropisyBezStorna(r2026))} note={`${formatPct(podilBezStorna(r2026))} hrubé fakturace`} />
      </StatGrid>

      <Evidence
        title="Číslo, které tvrzení zdánlivě podporuje"
        description={`Dobropisy (doklady DB…) v roce 2026 jsou ${formatMilPrecise(r2026.dobropisy)} Kč, tedy ${formatPct(-r2026.dobropisy / r2026.ciste_trzby)} čistých tržeb, zatímco v roce 2025 jen ${formatMilPrecise(r2025.dobropisy)}. Číslo je spočítané správně.`}
        sources={[{ fn: "getDobropisyPodleRoku", file, sql: dobropisyPodleRokuSql }]}
      >
        <DataTable
          rows={roky}
          rowKey={(r) => r.rok}
          highlight={(r) => r.rok === 2026}
          columns={[
            { label: "Rok", render: (r) => r.rok },
            { label: "Hrubá fakturace (FA)", render: (r) => formatMil(r.hruba_fakturace), align: "right" },
            { label: "Dobropisy (DB)", render: (r) => formatMil(r.dobropisy), align: "right" },
            { label: "Čisté tržby", render: (r) => formatMil(r.ciste_trzby), align: "right" },
            { label: "Dobropisy / hrubá fakturace", render: (r) => formatPct(-r.dobropisy / r.hruba_fakturace), align: "right" },
            { label: "Dobropisy bez storna", render: (r) => formatMil(dobropisyBezStorna(r)), align: "right" },
            { label: "Bez storna / hrubá fakturace", render: (r) => formatPct(podilBezStorna(r)), align: "right" },
          ]}
        />
      </Evidence>

      <Evidence
        title="Informace, která to staví do jiného světla"
        description={
          faktura && dobropis ? (
            <>
              {formatMil(-r2026.storno_dobropisy)} z dobropisů je jediná dvojice dokladů pro {faktura.odberatel}: faktura{" "}
              {faktura.doklad} z {formatDate(faktura.datum)} na {formatDecimal(faktura.mnozstvi)} ks položky „
              {faktura.polozka}“ za {formatDecimal(faktura.cena_za_mj)} Kč/ks a dobropis {dobropis.doklad} z{" "}
              {formatDate(dobropis.datum)}, které se přesně vyruší. Jde zjevně o stornovanou chybnou fakturu, ne o
              reklamaci.
            </>
          ) : undefined
        }
        sources={[{ fn: "getStornovanaDvojice", file, sql: stornovanaDvojiceSql }]}
      >
        <DataTable
          rows={dvojice}
          rowKey={(r) => r.doklad}
          columns={[
            { label: "Doklad", render: (r) => <span className="font-medium">{r.doklad}</span> },
            { label: "Datum", render: (r) => formatDate(r.datum) },
            { label: "Odběratel", render: (r) => `${r.odberatel} (${r.zeme})` },
            { label: "Položka", render: (r) => r.polozka },
            { label: "Množství", render: (r) => formatDecimal(r.mnozstvi), align: "right" },
            { label: "Cena / ks", render: (r) => formatDecimal(r.cena_za_mj), align: "right" },
            { label: "Částka", render: (r) => formatMilPrecise(r.castka), align: "right" },
          ]}
        />
      </Evidence>

      <Evidence
        title="Pro srovnání: největší řádky v celé tabulce"
        description={
          dalsiNejvetsi
            ? `Řádky stornované dvojice jsou ${formatInt(Math.abs(nejvetsi[0].castka / dalsiNejvetsi.castka))}× větší než jakýkoli jiný řádek v datech (${dalsiNejvetsi.doklad}, ${formatMilPrecise(dalsiNejvetsi.castka)}).`
            : undefined
        }
        sources={[{ fn: "getNejvetsiRadky", file, sql: nejvetsiRadkySql }]}
      >
        <DataTable
          rows={nejvetsi}
          rowKey={(r) => r.doklad}
          columns={[
            { label: "Doklad", render: (r) => r.doklad },
            { label: "Odběratel", render: (r) => r.odberatel },
            { label: "Částka", render: (r) => formatMilPrecise(r.castka), align: "right" },
          ]}
        />
      </Evidence>

      <Interpretation title="Korektnější výklad">
        <p>
          Bez stornované dvojice jsou dobropisy 2026 {formatMil(dobropisyBezStorna(r2026))}, tedy{" "}
          {formatPct(podilBezStorna(r2026))} hrubé fakturace (v roce 2025 to bylo {formatPct(podilBezStorna(r2025))}).
          Dobropisy tedy skutečně rostou, ale z velmi malého základu. Stojí za sledování, nejde o krizi reklamací.
        </p>
        <p>
          Stejná dvojice zároveň nafukuje hrubou fakturaci 2026 na {formatMil(r2026.hruba_fakturace)} – kdo by sledoval
          „fakturaci“ místo čistých tržeb, viděl by naopak rekordní růst.
        </p>
      </Interpretation>
    </QuestionPage>
  );
}
