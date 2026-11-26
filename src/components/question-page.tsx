import Link from "next/link";
import type { ReactNode } from "react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { getQuestion, type QuestionSlug } from "@/lib/questions";
import { fill, texts } from "@/lib/texts";

export function QuestionPage({ slug, children }: { slug: QuestionSlug; children: ReactNode }) {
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
      <div className="mt-10 flex flex-col gap-14">{children}</div>
    </main>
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
