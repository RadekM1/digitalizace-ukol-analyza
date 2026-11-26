import { LogOut } from "lucide-react";
import Link from "next/link";
import { signOut } from "@/auth";
import { questions } from "@/lib/questions";
import { fill, texts } from "@/lib/texts";

const t = texts.uvod;

export default function Home() {
  const sections = Object.groupBy(questions, (question) => question.section);
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-12">
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm font-medium text-muted">{t.podnadpis}</p>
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
      </div>
      <h1 className="mt-1 text-3xl font-semibold tracking-tight">{t.nadpis}</h1>
      <p className="mt-3 leading-7 text-secondary">{t.popis}</p>

      {Object.entries(sections).map(([section, items]) => (
        <section key={section} className="mt-10">
          <h2 className="text-sm font-semibold tracking-wide text-muted uppercase">{section}</h2>
          <ul className="mt-3 divide-y divide-line rounded-lg border border-line bg-surface">
            {items?.map((question) => (
              <li key={question.slug}>
                <Link
                  href={`/otazky/${question.slug}`}
                  className="flex items-baseline gap-4 px-4 py-3 hover:bg-subtle"
                >
                  <span className="w-6 text-right text-sm text-muted tabular-nums">
                    {fill(t.cisloOtazky, { cislo: question.number })}
                  </span>
                  <span className="font-medium">{question.title}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <section className="mt-10">
        <h2 className="text-sm font-semibold tracking-wide text-muted uppercase">{t.zdrojovaData}</h2>
        <Link href="/data" className="mt-3 block rounded-lg border border-line bg-surface px-4 py-3 hover:bg-subtle">
          <span className="font-medium">{t.vsechnyRadky}</span>
          <span className="mt-1 block text-sm text-secondary">{t.vsechnyRadkyPopis}</span>
        </Link>
      </section>
    </main>
  );
}
