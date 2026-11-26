import { texts } from "@/lib/texts";

const definitions = [
  { slug: "zdravi-firmy", section: "a", number: 1 },
  { slug: "rozklad-marze", section: "a", number: 2 },
  { slug: "odchod-zakaznika", section: "b", number: 3 },
  { slug: "ohrozeni-zakaznici", section: "b", number: 4 },
  { slug: "novi-zakaznici", section: "b", number: 5 },
  { slug: "strukturalni-zmena", section: "c", number: 6 },
  { slug: "sezonnost", section: "c", number: 7 },
  { slug: "predikce-zakazniku", section: "d", number: 8 },
  { slug: "presnost-modelu", section: "d", number: 9 },
  { slug: "klamave-cislo", section: "e", number: 10 },
] as const;

export type QuestionSlug = (typeof definitions)[number]["slug"];

export const questions = definitions.map((question) => ({
  ...question,
  section: texts.sekce[question.section],
  title: texts.otazky[question.slug].nazev,
  assignment: texts.otazky[question.slug].zadani,
}));

export function getQuestion(slug: QuestionSlug) {
  return questions.find((question) => question.slug === slug)!;
}
