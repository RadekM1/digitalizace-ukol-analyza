"use client";

import {
  Bar,
  BarChart as RechartsBarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart as RechartsLineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatByUnit, type ChartUnit } from "@/lib/format";

type Datum = Record<string, string | number | null>;

type ChartProps = {
  data: Datum[];
  xKey: string;
  series: { key: string; label: string }[];
  unit: ChartUnit;
  reference?: number;
};

const axisTick = { fill: "var(--text-muted)", fontSize: 12 };
const seriesColor = (index: number) => `var(--series-${index + 1})`;
const tooltipStyle = {
  contentStyle: {
    background: "var(--surface)",
    border: "1px solid var(--line)",
    borderRadius: 8,
    fontSize: 12,
  },
  labelStyle: { color: "var(--foreground)", fontWeight: 600 },
  itemStyle: { color: "var(--text-secondary)" },
};
const legendLabel = (value: string) => <span style={{ color: "var(--text-secondary)", fontSize: 12 }}>{value}</span>;

export function LineChart({ data, xKey, series, unit, reference }: ChartProps) {
  return (
    <div className="h-80 w-full rounded-lg border border-line bg-surface p-4">
      <ResponsiveContainer>
        <RechartsLineChart data={data} margin={{ top: 8, right: 16, bottom: 0, left: 8 }}>
          <CartesianGrid stroke="var(--grid)" vertical={false} />
          <XAxis dataKey={xKey} tick={axisTick} stroke="var(--axis)" tickLine={false} />
          <YAxis
            tick={axisTick}
            tickFormatter={(value: number) => formatByUnit(unit, value)}
            axisLine={false}
            tickLine={false}
            width={72}
          />
          {reference !== undefined && <ReferenceLine y={reference} stroke="var(--axis)" />}
          <Tooltip
            {...tooltipStyle}
            cursor={{ stroke: "var(--axis)" }}
            formatter={(value) => formatByUnit(unit, Number(value))}
          />
          <Legend formatter={legendLabel} itemSorter={null} />
          {series.map((item, index) => (
            <Line
              key={item.key}
              type="linear"
              dataKey={item.key}
              name={item.label}
              stroke={seriesColor(index)}
              strokeWidth={2}
              dot={{ r: 4, fill: seriesColor(index), stroke: "var(--surface)", strokeWidth: 2 }}
              activeDot={{ r: 6, stroke: "var(--surface)", strokeWidth: 2 }}
              isAnimationActive={false}
            />
          ))}
        </RechartsLineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function BarChart({
  data,
  xKey,
  series,
  unit,
  stacked = false,
  compact = false,
}: ChartProps & { stacked?: boolean; compact?: boolean }) {
  return (
    <div className={compact ? "h-24 w-full" : "h-80 w-full rounded-lg border border-line bg-surface p-4"}>
      <ResponsiveContainer>
        <RechartsBarChart
          data={data}
          margin={compact ? { top: 4, right: 4, bottom: 0, left: 0 } : { top: 8, right: 16, bottom: 0, left: 8 }}
          barGap={2}
        >
          <CartesianGrid stroke="var(--grid)" vertical={false} />
          <XAxis dataKey={xKey} tick={axisTick} stroke="var(--axis)" tickLine={false} />
          <YAxis
            hide={compact}
            tick={axisTick}
            tickFormatter={(value: number) => formatByUnit(unit, value)}
            axisLine={false}
            tickLine={false}
            width={72}
          />
          <ReferenceLine y={0} stroke="var(--axis)" />
          <Tooltip
            {...tooltipStyle}
            cursor={{ fill: "var(--subtle)" }}
            formatter={(value) => formatByUnit(unit, Number(value))}
          />
          <Legend
            formatter={legendLabel}
            itemSorter={null}
            verticalAlign={compact ? "top" : "bottom"}
            align={compact ? "right" : "center"}
            iconSize={compact ? 10 : 14}
          />
          {series.map((item, index) => (
            <Bar
              key={item.key}
              dataKey={item.key}
              name={item.label}
              fill={seriesColor(index)}
              stackId={stacked ? "stack" : undefined}
              maxBarSize={24}
              radius={!stacked || index === series.length - 1 ? [4, 4, 0, 0] : 0}
              stroke={stacked ? "var(--surface)" : undefined}
              strokeWidth={stacked ? 2 : 0}
              isAnimationActive={false}
            />
          ))}
        </RechartsBarChart>
      </ResponsiveContainer>
    </div>
  );
}
