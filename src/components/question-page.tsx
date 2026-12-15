import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { getQuestion, type QuestionSlug } from "@/lib/questions";
import { fill, rich, texts } from "@/lib/texts";

export function QuestionPage({
  slug,
  shrnuti,
  children,
}: {
  slug: QuestionSlug;
  shrnuti: Record<string, string | number>;
  children: ReactNode;
}) {
  const question = getQuestion(slug);
  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-10">
      <Link href="/" className="text-sm text-muted hover:text-foreground">
        {texts.spolecne.zpetNaOtazky}
      </Link>
      <p className="mt-6 text-sm font-medium text-muted">
        {fill(texts.spolecne.zahlaviOtazky, { sekce: question.section, cislo: question.number })}
      </p>
      <h1 className="mt-1 text-3xl font-semibold tracking-tight">{question.title}</h1>
      <Accordion className="mt-6 rounded-lg border border-line bg-subtle px-5">
        <AccordionItem>
          <AccordionTrigger className="items-center py-4">{texts.spolecne.zadani}</AccordionTrigger>
          <AccordionContent className="pb-5 leading-6 text-secondary">
            {question.assignment.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </AccordionContent>
        </AccordionItem>
      </Accordion>
      <Summary slug={slug} values={shrnuti} />
      <div className="mt-10 flex flex-col gap-14">{children}</div>
    </main>
  );
}

function Summary({ slug, values }: { slug: QuestionSlug; values: Record<string, string | number> }) {
  const labels = texts.spolecne.shrnuti;
  const content = texts.otazky[slug].shrnuti;
  const items = [
    { label: labels.vysledek, text: rich(content.vysledek, values) },
    {
      label: labels.postup,
      text: (
        <>
          {rich(content.postup, values)}
          <span className="mt-1 block text-sm text-muted">{labels.kod}</span>
        </>
      ),
    },
    { label: labels.kvalita, text: rich(content.kvalita, values) },
    { label: labels.dukazy, text: rich(content.dukazy, values) },
    { label: labels.proFirmu, text: <strong>{rich(content.proFirmu, values)}</strong> },
  ];
  return (
    <section className="mt-6 rounded-lg border border-line bg-surface p-6 shadow-sm">
      <h2 className="text-xl font-semibold">{labels.nadpis}</h2>
      <dl className="mt-4 grid gap-x-6 gap-y-4 leading-6 md:grid-cols-[11rem_1fr]">
        {items.map((item) => (
          <Fragment key={item.label}>
            <dt className="text-sm font-medium text-muted md:pt-0.5">{item.label}</dt>
            <dd>{item.text}</dd>
          </Fragment>
        ))}
      </dl>
    </section>
  );
}

export function Interpretation({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Accordion className="rounded-lg border-l-4 border-(--series-1) bg-surface px-6 shadow-sm">
      <AccordionItem>
        <AccordionTrigger className="items-center py-5 text-xl font-semibold">{title}</AccordionTrigger>
        <AccordionContent className="pb-6 text-base leading-7">{children}</AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}
