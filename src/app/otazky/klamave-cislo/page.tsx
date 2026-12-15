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
import { fill, texts } from "@/lib/texts";

const file = "src/lib/analyses/e10-klamave-cislo.ts";
const t = texts.otazky["klamave-cislo"];

export default async function Page() {
  const [roky, dvojice, nejvetsi] = await Promise.all([getDobropisyPodleRoku(), getStornovanaDvojice(), getNejvetsiRadky()]);
  const rok = (value: number) => roky.find((row) => row.rok === value)!;
  const [r2025, r2026] = [rok(2025), rok(2026)];
  const dobropisyBezStorna = (r: (typeof roky)[number]) => r.dobropisy - r.storno_dobropisy;
  const fakturaceBezStorna = (r: (typeof roky)[number]) => r.hruba_fakturace - r.stornovana_fakturace;
  const podilBezStorna = (r: (typeof roky)[number]) => -dobropisyBezStorna(r) / fakturaceBezStorna(r);
  const [faktura, dobropis] = [dvojice.find((r) => r.castka > 0), dvojice.find((r) => r.castka < 0)];
  const dalsiNejvetsi = nejvetsi.find((r) => !dvojice.some((d) => d.doklad === r.doklad));
  const hodnoty = {
    dobropisyBezStorna: formatMil(dobropisyBezStorna(r2026)),
    podil2026: formatPct(podilBezStorna(r2026)),
    podil2025: formatPct(podilBezStorna(r2025)),
    hrubaFakturace: formatMil(r2026.hruba_fakturace),
  };

  return (
    <QuestionPage
      slug="klamave-cislo"
      shrnuti={{
        ...hodnoty,
        dobropisy2026: formatMil(-r2026.dobropisy),
        storno: formatMil(-r2026.storno_dobropisy),
        podilStorna: formatPct(r2026.storno_dobropisy / r2026.dobropisy),
        dobropisyBezStornaAbs: formatMil(-dobropisyBezStorna(r2026)),
        nasobek: dalsiNejvetsi ? formatInt(Math.abs(nejvetsi[0].castka / dalsiNejvetsi.castka)) : "",
      }}
    >
      <Interpretation title={t.tvrzeni.nadpis}>
        <p className="text-lg">{t.tvrzeni.text}</p>
      </Interpretation>

      <StatGrid>
        <Stat
          label={t.ukazatele.dobropisy2026}
          value={formatMil(r2026.dobropisy)}
          note={fill(t.ukazatele.dobropisy2026Poznamka, { dobropisy2025: formatMil(r2025.dobropisy) })}
        />
        <Stat label={t.ukazatele.podilNaTrzbach} value={formatPct(-r2026.dobropisy / r2026.ciste_trzby)} />
        <Stat label={t.ukazatele.stornovanaDvojice} value={formatMil(r2026.storno_dobropisy)} />
        <Stat
          label={t.ukazatele.bezStorna}
          value={formatMil(dobropisyBezStorna(r2026))}
          note={fill(t.ukazatele.bezStornaPoznamka, { podil: formatPct(podilBezStorna(r2026)) })}
        />
      </StatGrid>

      <Evidence
        title={t.cislo.nadpis}
        description={fill(t.cislo.popis, {
          dobropisy2026: formatMilPrecise(r2026.dobropisy),
          podil: formatPct(-r2026.dobropisy / r2026.ciste_trzby),
          dobropisy2025: formatMilPrecise(r2025.dobropisy),
        })}
        sources={[{ fn: "getDobropisyPodleRoku", file, sql: dobropisyPodleRokuSql }]}
      >
        <DataTable
          rows={roky}
          rowKey={(r) => r.rok}
          highlight={(r) => r.rok === 2026}
          columns={[
            { label: t.cislo.sloupce.rok, render: (r) => r.rok },
            { label: t.cislo.sloupce.hrubaFakturace, render: (r) => formatMil(r.hruba_fakturace), align: "right" },
            { label: t.cislo.sloupce.dobropisy, render: (r) => formatMil(r.dobropisy), align: "right" },
            { label: t.cislo.sloupce.cisteTrzby, render: (r) => formatMil(r.ciste_trzby), align: "right" },
            { label: t.cislo.sloupce.podilNaFakturaci, render: (r) => formatPct(-r.dobropisy / r.hruba_fakturace), align: "right" },
            { label: t.cislo.sloupce.bezStorna, render: (r) => formatMil(dobropisyBezStorna(r)), align: "right" },
            { label: t.cislo.sloupce.podilBezStorna, render: (r) => formatPct(podilBezStorna(r)), align: "right" },
          ]}
        />
      </Evidence>

      <Evidence
        title={t.jineSvetlo.nadpis}
        description={
          faktura && dobropis
            ? fill(t.jineSvetlo.popis, {
                storno: formatMil(-r2026.storno_dobropisy),
                odberatel: faktura.odberatel,
                faktura: faktura.doklad,
                datumFaktury: formatDate(faktura.datum),
                mnozstvi: formatDecimal(faktura.mnozstvi),
                polozka: faktura.polozka,
                cena: formatDecimal(faktura.cena_za_mj),
                dobropis: dobropis.doklad,
                datumDobropisu: formatDate(dobropis.datum),
              })
            : undefined
        }
        sources={[{ fn: "getStornovanaDvojice", file, sql: stornovanaDvojiceSql }]}
      >
        <DataTable
          rows={dvojice}
          rowKey={(r) => r.doklad}
          columns={[
            { label: t.jineSvetlo.sloupce.doklad, render: (r) => <span className="font-medium">{r.doklad}</span> },
            { label: t.jineSvetlo.sloupce.datum, render: (r) => formatDate(r.datum) },
            {
              label: t.jineSvetlo.sloupce.odberatel,
              render: (r) => fill(t.jineSvetlo.odberatel, { odberatel: r.odberatel, zeme: r.zeme }),
            },
            { label: t.jineSvetlo.sloupce.polozka, render: (r) => r.polozka },
            { label: t.jineSvetlo.sloupce.mnozstvi, render: (r) => formatDecimal(r.mnozstvi), align: "right" },
            { label: t.jineSvetlo.sloupce.cena, render: (r) => formatDecimal(r.cena_za_mj), align: "right" },
            { label: t.jineSvetlo.sloupce.castka, render: (r) => formatMilPrecise(r.castka), align: "right" },
          ]}
        />
      </Evidence>

      <Evidence
        title={t.nejvetsiRadky.nadpis}
        description={
          dalsiNejvetsi
            ? fill(t.nejvetsiRadky.popis, {
                nasobek: formatInt(Math.abs(nejvetsi[0].castka / dalsiNejvetsi.castka)),
                doklad: dalsiNejvetsi.doklad,
                castka: formatMilPrecise(dalsiNejvetsi.castka),
              })
            : undefined
        }
        sources={[{ fn: "getNejvetsiRadky", file, sql: nejvetsiRadkySql }]}
      >
        <DataTable
          rows={nejvetsi}
          rowKey={(r) => r.doklad}
          columns={[
            { label: t.nejvetsiRadky.sloupce.doklad, render: (r) => r.doklad },
            { label: t.nejvetsiRadky.sloupce.odberatel, render: (r) => r.odberatel },
            { label: t.nejvetsiRadky.sloupce.castka, render: (r) => formatMilPrecise(r.castka), align: "right" },
          ]}
        />
      </Evidence>

      <Interpretation title={t.vyklad.nadpis}>
        {t.vyklad.odstavce.map((odstavec) => (
          <p key={odstavec}>{fill(odstavec, hodnoty)}</p>
        ))}
      </Interpretation>
    </QuestionPage>
  );
}
