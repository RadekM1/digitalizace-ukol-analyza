const millions = new Intl.NumberFormat("cs-CZ", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const millionsPrecise = new Intl.NumberFormat("cs-CZ", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const integer = new Intl.NumberFormat("cs-CZ", { maximumFractionDigits: 0 });
const decimal = new Intl.NumberFormat("cs-CZ", { maximumFractionDigits: 2 });
const percent = new Intl.NumberFormat("cs-CZ", { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1 });
const date = new Intl.DateTimeFormat("cs-CZ", { timeZone: "UTC" });

export const formatMil = (value: number | null) => {
  if (value === null) return "–";
  if (value !== 0 && Math.abs(value) < 1e6) return `${millions.format(value / 1e3)} tis.`;
  return `${millions.format(value / 1e6)} M`;
};
export const formatMilPrecise = (value: number | null) =>
  value === null ? "–" : `${millionsPrecise.format(value / 1e6)} M`;
export const formatInt = (value: number | null) => (value === null ? "–" : integer.format(value));
export const formatDecimal = (value: number | null) => (value === null ? "–" : decimal.format(value));
export const formatPct = (ratio: number | null) => (ratio === null ? "–" : percent.format(ratio));
export const formatPb = (ratio: number | null) =>
  ratio === null ? "–" : `${ratio >= 0 ? "+" : ""}${millionsPrecise.format(ratio * 100)} pb`;
export const formatDate = (value: Date | null) => (value === null ? "–" : date.format(value));

export type ChartUnit = "mil" | "pct" | "pb" | "index";

export const formatByUnit = (unit: ChartUnit, value: number) =>
  unit === "mil"
    ? formatMil(value)
    : unit === "pct"
      ? formatPct(value)
      : unit === "pb"
        ? formatPb(value)
        : integer.format(value);
