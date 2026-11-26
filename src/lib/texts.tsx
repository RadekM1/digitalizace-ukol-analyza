import { createElement, type ReactNode } from "react";
import { fill } from "@/lib/fill";
import texts from "@/texts/app.json";

export { fill, texts };
export type Texts = typeof texts;

export function rich(template: string, values: Record<string, string | number> = {}) {
  const parts = fill(template, values).split(/<(strong|code)>(.*?)<\/\1>/);
  const nodes: ReactNode[] = [];
  for (let index = 0; index < parts.length; index += 3) {
    nodes.push(parts[index]);
    if (index + 2 < parts.length) nodes.push(createElement(parts[index + 1], { key: index }, parts[index + 2]));
  }
  return nodes;
}
