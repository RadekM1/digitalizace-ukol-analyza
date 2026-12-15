import { LogOut, TriangleAlert } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { signOut } from "@/auth";
import { BarChart } from "@/components/charts";
import { Verdict } from "@/components/stat";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { getRocniUkazatele } from "@/lib/analyses/a1-zdravi-firmy";
import { getCelkovaMarze, getRozkladMarze } from "@/lib/analyses/a2-rozklad-marze";
import { getDopadOdchodu } from "@/lib/analyses/b3-odchod-zakaznika";
import { getOhrozeniZakaznici, type OhrozenyZakaznik } from "@/lib/analyses/b4-ohrozeni-zakaznici";
import { getDobropisyPodleRoku } from "@/lib/analyses/e10-klamave-cislo";
import { formatMilKc, formatPct } from "@/lib/format";
import { questions } from "@/lib/questions";
import { fill, rich, texts } from "@/lib/texts";
import { hodnoceni, ukazatele, zdraviFirmy } from "@/lib/zdravi-firmy";

const t = texts.uvod;
const kriteriaTexty = texts.otazky["ohrozeni-zakaznici"].kriteria;

const kratkyNazev = (nazev: string) => nazev.replace(/,?\s+(spol\. s r\.o\.|s\.r\.o\.|a\.s\.)$/, "");

const splneneKriteria = (z: OhrozenyZakaznik) =>
  (
    [
      ["A", z.a_propad_trzeb],
      ["B", z.b_dlouho_nenakoupil],
      ["C", z.c_mene_objednavek],
      ["D", z.d_dlouhodoby_pokles],
    ] as const
  )
    .filter(([, splneno]) => splneno)
    .map(([kod]) => kod);

function Rozhodnuti({
  pro,
  otazka,
  odpoved,
  neReknou,
  href,
  children,
}: {
  pro: string;
  otazka: string;
  odpoved: string;
  neReknou: string;
  href: string;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col rounded-lg border border-line bg-surface px-4 py-3 shadow-sm">
      <p className="text-[11px] font-semibold tracking-wide text-muted uppercase">{pro}</p>
      <h2 className="mt-0.5 text-base leading-snug font-semibold">{otazka}</h2>
      <p className="mt-1.5 text-sm leading-snug font-semibold text-(--series-1)">{odpoved}</p>
      <div className="mt-2.5 flex flex-1 flex-col gap-2.5 text-sm">{children}</div>
      <p className="mt-2.5 border-t border-line pt-2 text-xs leading-snug text-secondary">
        <span className="font-semibold">{t.neReknou}</span> {neReknou}
      </p>
      <Link href={href} className="mt-1.5 text-sm font-medium text-(--series-1) hover:underline">
        {t.detail}
      </Link>
    </section>
  );
}

const th = "pb-1 text-left text-[11px] font-medium text-muted";
const thRight = "pb-1 text-right text-[11px] font-medium text-muted";

export default async function Home() {
  const [roky, dopad, ohrozeni, dobropisy, rozklad, celkova] = await Promise.all([
    getRocniUkazatele(),
    getDopadOdchodu(),
    getOhrozeniZakaznici(),
    getDobropisyPodleRoku(),
    getRozkladMarze(),
    getCelkovaMarze(),
  ]);
  const { r2021, r2026, hodnoty } = zdraviFirmy(roky);
  const nejvetsi = dopad[0];
  const nejvetsiPodleTrzeb = dopad.find((row) => row.poradi_dle_trzeb === 1)!;
  const dobropisy2026 = dobropisy.find((row) => row.rok === 2026)!;
  const efektMixu = rozklad.reduce((sum, row) => sum + row.efekt_mixu, 0);
  const [marze2021, marze2026] = [celkova[0].marze_pct, celkova[1].marze_pct];
  const sections = Object.groupBy(questions, (question) => question.section);
  const zdravi = texts.otazky["zdravi-firmy"];

  return (
    <main className="mx-auto w-full max-w-[1320px] px-5 py-2">
      <header className="flex items-center justify-between gap-4 border-b border-line pb-2">
        <p className="text-sm text-secondary">
          <span className="font-semibold text-foreground">{t.titulek}</span> · {t.kontext}
        </p>
        <form
          action={async () => {
            "use server";
            await signOut({ redirectTo: "/login" });
          }}
        >
          <button type="submit" className="flex items-center gap-1.5 text-sm text-muted hover:text-foreground">
            <LogOut className="size-4" />
            {t.odhlasit}
          </button>
        </form>
      </header>

      <div className="mt-2 grid gap-3 lg:grid-cols-[1.3fr_1fr_1fr]">
        <Rozhodnuti
          pro={t.zdravi.pro}
          otazka={t.zdravi.otazka}
          odpoved={t.zdravi.odpoved}
          neReknou={t.zdravi.neReknou}
          href="/otazky/zdravi-firmy"
        >
          <table className="w-full text-xs tabular-nums">
            <thead>
              <tr>
                <th className={th}>{t.zdravi.sloupce.ukazatel}</th>
                <th className={thRight}>{t.zdravi.sloupce.rok2021}</th>
                <th className={thRight}>{t.zdravi.sloupce.rok2026}</th>
                <th className={`${th} pl-3`}>{t.zdravi.sloupce.hodnoceni}</th>
              </tr>
            </thead>
            <tbody>
              {ukazatele.map((u) => (
                <tr key={u.nazev} className="border-t border-line">
                  <td className="py-0.5" title={u.proc}>
                    {u.nazev}
                  </td>
                  <td className="py-0.5 text-right whitespace-nowrap">{u.format(u.hodnota(r2021))}</td>
                  <td className="py-0.5 text-right font-medium whitespace-nowrap">{u.format(u.hodnota(r2026))}</td>
                  <td className="py-0.5 pl-3">
                    <Verdict value={hodnoceni(u.hodnota(r2021), u.hodnota(r2026), u.vyssiJeLepsi)} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div>
            <p className="text-xs font-semibold">{t.zdravi.graf}</p>
            <BarChart
              compact
              stacked
              data={roky.map((r) => ({
                rok: String(r.rok),
                ostatni: r.trzby - r.trzby_nadnarodni_retail,
                nadnarodni: r.trzby_nadnarodni_retail,
              }))}
              xKey="rok"
              unit="mil"
              series={[
                { key: "ostatni", label: zdravi.trzbyPodleLet.serie.ostatni },
                { key: "nadnarodni", label: zdravi.trzbyPodleLet.serie.nadnarodni },
              ]}
            />
          </div>
          <div>
            <p className="text-xs font-semibold">{t.zdravi.vety}</p>
            <ol className="mt-1 list-decimal space-y-0.5 pl-4 text-xs leading-snug text-secondary">
              {zdravi.proReditele.odstavce.map((veta) => (
                <li key={veta}>{rich(veta, hodnoty)}</li>
              ))}
            </ol>
          </div>
        </Rozhodnuti>

        <Rozhodnuti
          pro={t.odchod.pro}
          otazka={t.odchod.otazka}
          odpoved={fill(t.odchod.odpoved, { nazev: kratkyNazev(nejvetsi.nazev), poradi: nejvetsi.poradi_dle_trzeb })}
          neReknou={t.odchod.neReknou}
          href="/otazky/odchod-zakaznika"
        >
          <div className="grid grid-cols-3 gap-2">
            {[
              {
                label: t.odchod.trzby,
                value: formatMilKc(nejvetsi.trzby_2026),
                note: fill(t.odchod.trzbyPoznamka, { podil: formatPct(nejvetsi.podil_na_trzbach_firmy) }),
              },
              { label: t.odchod.marze, value: formatMilKc(nejvetsi.marze_2026) },
              { label: t.odchod.podil, value: formatPct(nejvetsi.podil_na_marzi_firmy) },
            ].map((karta) => (
              <div key={karta.label} className="rounded-md border border-line px-2.5 py-2">
                <p className="text-base leading-tight font-semibold whitespace-nowrap">{karta.value}</p>
                <p className="mt-0.5 text-[11px] leading-tight text-secondary">{karta.label}</p>
                {karta.note && <p className="text-[11px] leading-tight text-muted">{karta.note}</p>}
              </div>
            ))}
          </div>
          <div>
            <p className="text-xs font-semibold">{t.odchod.zebricek}</p>
            <table className="mt-1 w-full text-xs tabular-nums">
              <thead>
                <tr>
                  <th className={th}>{t.odchod.sloupce.odberatel}</th>
                  <th className={thRight}>{t.odchod.sloupce.marze}</th>
                  <th className={thRight}>{t.odchod.sloupce.poradiTrzby}</th>
                </tr>
              </thead>
              <tbody>
                {dopad.slice(0, 5).map((r, index) => (
                  <tr key={r.nazev} className={`border-t border-line ${index === 0 ? "bg-highlight font-medium" : ""}`}>
                    <td className="py-1">{`${index + 1}. ${kratkyNazev(r.nazev)}`}</td>
                    <td className="py-1 text-right whitespace-nowrap">{formatMilKc(r.marze_2026)}</td>
                    <td className="py-1 text-right">{fill(t.odchod.poradi, { poradi: r.poradi_dle_trzeb })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs leading-snug text-secondary">
            {rich(t.odchod.nejvetsiPodleTrzeb, { nazev: kratkyNazev(nejvetsiPodleTrzeb.nazev) })}
          </p>
        </Rozhodnuti>

        <Rozhodnuti
          pro={t.ohrozeni.pro}
          otazka={t.ohrozeni.otazka}
          odpoved={fill(t.ohrozeni.odpoved, {
            pocet: ohrozeni.length,
            marze: formatMilKc(ohrozeni.reduce((sum, r) => sum + r.marze_2025, 0)),
            prvni: kratkyNazev(ohrozeni[0].nazev),
          })}
          neReknou={t.ohrozeni.neReknou}
          href="/otazky/ohrozeni-zakaznici"
        >
          <p className="text-xs leading-snug text-secondary">{rich(t.ohrozeni.definice)}</p>
          <div>
            <p className="text-xs font-semibold">{t.ohrozeni.razeni}</p>
            <table className="mt-1 w-full text-xs tabular-nums">
              <thead>
                <tr>
                  <th className={th}>{t.ohrozeni.sloupce.odberatel}</th>
                  <th className={th}>{t.ohrozeni.sloupce.kriteria}</th>
                  <th className={thRight}>{t.ohrozeni.sloupce.marze}</th>
                </tr>
              </thead>
              <tbody>
                {ohrozeni.slice(0, 10).map((r) => (
                  <tr key={r.odber_id} className="border-t border-line">
                    <td className="py-[2px]">{kratkyNazev(r.nazev)}</td>
                    <td className="py-[2px]">
                      <span className="flex gap-1">
                        {splneneKriteria(r).map((kod) => (
                          <span
                            key={kod}
                            title={`${kod}: ${kriteriaTexty[kod]}`}
                            className="rounded bg-subtle px-1 text-[10px] font-semibold text-secondary"
                          >
                            {kod}
                          </span>
                        ))}
                      </span>
                    </td>
                    <td className="py-[2px] text-right whitespace-nowrap">{formatMilKc(r.marze_2025)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <Link href="/otazky/ohrozeni-zakaznici" className="mt-1 inline-block text-xs text-(--series-1) hover:underline">
              {fill(t.ohrozeni.celySeznam, { pocet: ohrozeni.length })}
            </Link>
          </div>
        </Rozhodnuti>
      </div>

      <section className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 rounded-lg border border-line bg-subtle px-4 py-1.5 text-[13px]">
        <span className="flex items-center gap-1.5 font-semibold">
          <TriangleAlert className="size-4 text-critical" />
          {t.pozor.nadpis}
        </span>
        <span>
          {fill(t.pozor.dobropisy, {
            dobropisy: formatMilKc(dobropisy2026.dobropisy),
            podil: formatPct(dobropisy2026.storno_dobropisy / dobropisy2026.dobropisy),
          })}{" "}
          <Link href="/otazky/klamave-cislo" className="font-medium text-(--series-1) hover:underline">
            {t.pozor.dobropisyOdkaz}
          </Link>
        </span>
        <span>
          {fill(t.pozor.marze, {
            marze2021: formatPct(marze2021),
            marze2026: formatPct(marze2026),
            podilMixu: formatPct(efektMixu / (marze2026 - marze2021)),
          })}{" "}
          <Link href="/otazky/rozklad-marze" className="font-medium text-(--series-1) hover:underline">
            {t.pozor.marzeOdkaz}
          </Link>
        </span>
      </section>

      <Accordion className="mt-2 rounded-lg border border-line bg-surface px-4">
        <AccordionItem>
          <AccordionTrigger className="items-center py-2">{t.priloha}</AccordionTrigger>
          <AccordionContent className="pb-4">
            <div className="grid gap-x-8 gap-y-4 md:grid-cols-2 lg:grid-cols-3">
              {Object.entries(sections).map(([section, items]) => (
                <div key={section}>
                  <h3 className="text-xs font-semibold tracking-wide text-muted uppercase">{section}</h3>
                  <ul className="mt-1 space-y-1 text-sm">
                    {items?.map((question) => (
                      <li key={question.slug}>
                        <Link href={`/otazky/${question.slug}`} className="hover:text-(--series-1) hover:underline">
                          {fill(t.cisloOtazky, { cislo: question.number })} {question.title}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
              <div>
                <h3 className="text-xs font-semibold tracking-wide text-muted uppercase">{t.zdrojovaData}</h3>
                <Link href="/data" className="mt-1 block text-sm hover:text-(--series-1) hover:underline">
                  {t.vsechnyRadky}
                </Link>
                <p className="text-xs text-secondary">{t.vsechnyRadkyPopis}</p>
              </div>
            </div>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </main>
  );
}
