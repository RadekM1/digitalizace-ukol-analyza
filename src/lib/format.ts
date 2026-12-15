import { fill } from "@/lib/fill";
import formatTexts from "@/texts/format.json";

const { prazdne } = formatTexts;
const millions = new Intl.NumberFormat("cs-CZ", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const millionsPrecise = new Intl.NumberFormat("cs-CZ", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const integer = new Intl.NumberFormat("cs-CZ", { maximumFractionDigits: 0 });
const decimal = new Intl.NumberFormat("cs-CZ", { maximumFractionDigits: 2 });
const percent = new Intl.NumberFormat("cs-CZ", { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1 });
const date = new Intl.DateTimeFormat("cs-CZ", { timeZone: "UTC" });

export const formatMil = (value: number | null) => {
  if (value === null) return prazdne;
  if (value !== 0 && Math.abs(value) < 1e6) return fill(formatTexts.tisice, { hodnota: millions.format(value / 1e3) });
  return fill(formatTexts.miliony, { hodnota: millions.format(value / 1e6) });
};
export const formatMilKc = (value: number) =>
  value !== 0 && Math.abs(value) < 1e6
    ? fill(formatTexts.tisiceKc, { hodnota: integer.format(value / 1e3) })
    : fill(formatTexts.milionyKc, { hodnota: millions.format(value / 1e6) });
export const formatMilPrecise = (value: number | null) =>
  value === null ? prazdne : fill(formatTexts.miliony, { hodnota: millionsPrecise.format(value / 1e6) });
export const formatInt = (value: number | null) => (value === null ? prazdne : integer.format(value));
export const formatDecimal = (value: number | null) => (value === null ? prazdne : decimal.format(value));
export const formatPct = (ratio: number | null) => (ratio === null ? prazdne : percent.format(ratio));
export const formatPb = (ratio: number | null) =>
  ratio === null
    ? prazdne
    : fill(formatTexts.procentniBody, { hodnota: `${ratio >= 0 ? "+" : ""}${millionsPrecise.format(ratio * 100)}` });
export const formatDate = (value: Date | null) => (value === null ? prazdne : date.format(value));

export type ChartUnit = "mil" | "pct" | "pb" | "index";

export const formatByUnit = (unit: ChartUnit, value: number) =>
  unit === "mil"
    ? formatMil(value)
    : unit === "pct"
      ? formatPct(value)
      : unit === "pb"
        ? formatPb(value)
        : integer.format(value);
