import { FilterBar } from "./FilterBar";
import { useFilters } from "@/hooks/useFilters";
import { useMemo, useRef } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  ResponsiveContainer,
  ReferenceLine,
  Customized,
} from "recharts";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import * as XLSX from "xlsx";

// ----------------------------
// 1) Base sensitivity data by METRIC
// ----------------------------
const baseSensitivityByMetric: Record<
  string,
  { name: string; minPct: number; maxPct: number }[]
> = {
  "total-demand": [
    { name: "GTN", minPct: -15, maxPct: 15 },
    { name: "Price", minPct: -8, maxPct: 8 },
    { name: "Compliance Rate", minPct: -5, maxPct: 5 },
    { name: "Avg Vials", minPct: -7, maxPct: 7 },
    { name: "Market Share", minPct: -14, maxPct: 14 },
    { name: "Treatment Rate", minPct: -9, maxPct: 9 },
    { name: "Diagnosis Rate", minPct: -8, maxPct: 8 },
  ],
  "net-revenue": [
    { name: "GTN", minPct: -12, maxPct: 12 },
    { name: "Price", minPct: -14, maxPct: 14 },
    { name: "Compliance Rate", minPct: -4, maxPct: 4 },
    { name: "Avg Vials", minPct: -6, maxPct: 6 },
    { name: "Market Share", minPct: -10, maxPct: 10 },
    { name: "Treatment Rate", minPct: -7, maxPct: 7 },
    { name: "Diagnosis Rate", minPct: -6, maxPct: 6 },
  ],
  compliance: [
    { name: "GTN", minPct: -6, maxPct: 6 },
    { name: "Price", minPct: -17, maxPct: 17 },
    { name: "Compliance Rate", minPct: -5, maxPct: 5 },
    { name: "Avg Vials", minPct: -8, maxPct: 8 },
    { name: "Market Share", minPct: -13, maxPct: 13 },
    { name: "Treatment Rate", minPct: -9, maxPct: 9 },
    { name: "Diagnosis Rate", minPct: -8, maxPct: 8 },
  ],
  "dose-month": [
    { name: "GTN", minPct: -12, maxPct: 12 },
    { name: "Price", minPct: -14, maxPct: 14 },
    { name: "Compliance Rate", minPct: -4, maxPct: 4 },
    { name: "Avg Vials", minPct: -6, maxPct: 6 },
    { name: "Market Share", minPct: -10, maxPct: 10 },
    { name: "Treatment Rate", minPct: -7, maxPct: 7 },
    { name: "Diagnosis Rate", minPct: -6, maxPct: 6 },
  ],
  "access-percent": [
    { name: "GTN", minPct: -5, maxPct: 5 },
    { name: "Price", minPct: -7, maxPct: 7 },
    { name: "Compliance Rate", minPct: -1, maxPct: 1 },
    { name: "Avg Vials", minPct: -6, maxPct: 6 },
    { name: "Market Share", minPct: -8, maxPct: 8 },
    { name: "Treatment Rate", minPct: -6, maxPct: 6 },
    { name: "Diagnosis Rate", minPct: -3, maxPct: 3 },
  ],
  "wac-price": [
    { name: "GTN", minPct: -7, maxPct: 7 },
    { name: "Price", minPct: -9, maxPct: 9 },
    { name: "Compliance Rate", minPct: -3, maxPct: 3 },
    { name: "Avg Vials", minPct: -6, maxPct: 6 },
    { name: "Market Share", minPct: -11, maxPct: 11 },
    { name: "Treatment Rate", minPct: -7, maxPct: 7 },
    { name: "Diagnosis Rate", minPct: -6, maxPct: 6 },
  ],
};

const BASE_REVENUE = 500;

const lineMultipliers: Record<string, number> = {
  all: 1.0,
  "1l": 0.85,
  "2l": 0.75,
  "3l": 0.6,
  "4l+": 0.45,
};

const formatM = (v: number) => `${v >= 0 ? "+" : "-"}$${Math.abs(v)}M`;

export function SensitivityTab() {
  const { filters, updateFilter, horizonOptions, getDisplayHorizon, getBrandLabel } =
    useFilters("summary");

  const chartRef = useRef<HTMLDivElement>(null);

  const handleExportPDF = async () => {
    try {
    // --- Pick ONE of the three URL strategies below (based on your setup) ---

    // (A) Most reliable (recommended):
    // Put the file at: /public/assets/example_data.xlsx
    // and use this URL:
    const fileUrl = "/assets/example_data.xlsx";

    // (B) If your bundler supports import.meta.url resolution (Vite):
    // const fileUrl = new URL("@/assets/example_data.xlsx", import.meta.url).toString();

    // (C) If your bundler supports importing asset URLs (CRA/Webpack/Next):
    // import exampleXlsxUrl from "@/assets/example_data.xlsx";
    // const fileUrl = exampleXlsxUrl;

    const res = await fetch(fileUrl);
    if (!res.ok) throw new Error(`Failed to fetch file: ${res.status} ${res.statusText}`);

    const blob = await res.blob();

    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `example_data_${new Date().toISOString().split("T")[0]}.xlsx`;

    document.body.appendChild(a);
    a.click();
    a.remove();

    URL.revokeObjectURL(url);
  } catch (e) {
    console.error("Error downloading Excel:", e);
  }
  };

  const baseSensitivityData = useMemo(() => {
    return (
      baseSensitivityByMetric[filters.metric] ||
      baseSensitivityByMetric["total-demand"]
    );
  }, [filters.metric]);

  const sensitivityData = useMemo(() => {
    const lineMultiplier = lineMultipliers[filters.line] || 1.0;

    const startYear =
      filters.granularity === "annually"
        ? parseInt(filters.horizonStart)
        : parseInt(filters.horizonStart.split("-")[1]) + 2000;

    const endYear =
      filters.granularity === "annually"
        ? parseInt(filters.horizonEnd)
        : parseInt(filters.horizonEnd.split("-")[1]) + 2000;

    const yearRange = endYear - startYear + 1;
    const horizonScale = 0.8 + yearRange * 0.1;

    const brandScale =
      filters.brand === "brand-a" ? 1.0 : filters.brand === "brand-b" ? 0.85 : 0.7;

    const metricScale = filters.metric === "net-revenue" ? 1.15 : 1.0;

    const effectiveRevenue =
      BASE_REVENUE * lineMultiplier * horizonScale * brandScale * metricScale;

    return baseSensitivityData.map((item) => ({
      name: item.name,
      min: Math.round((item.minPct / 100) * effectiveRevenue),
      max: Math.round((item.maxPct / 100) * effectiveRevenue),
    }));
  }, [
    baseSensitivityData,
    filters.line,
    filters.horizonStart,
    filters.horizonEnd,
    filters.granularity,
    filters.brand,
    filters.metric,
  ]);

  const chartData = useMemo(() => {
    return sensitivityData.map((d) => ({
      name: d.name,
      downside: d.min,
      upside: d.max,
    }));
  }, [sensitivityData]);

  const xDomain = useMemo(() => {
    const allValues = sensitivityData.flatMap((d) => [Math.abs(d.min), Math.abs(d.max)]);
    const maxAbs = Math.max(...allValues, 1);
    const roundedMax = Math.ceil(maxAbs / 25) * 25;
    return [-roundedMax, roundedMax] as [number, number];
  }, [sensitivityData]);

  /**
   * ✅ Dynamic labels for BOTH sides:
   * - Right label: xScale(upside) + pad
   * - Left label:  xScale(downside) - pad  (this tracks bar width like the right side)
   *
   * Note: xScale maps a numeric value to pixel x within the plot area.
   * For negative values, xScale(downside) is left of the zero line and equals the bar's end.
   */
  const OutsideLabels = (props: any) => {
    const { xAxisMap, yAxisMap, data } = props;

    const xAxisKey = Object.keys(xAxisMap)[0];
    const yAxisKey = Object.keys(yAxisMap)[0];
    const xScale = xAxisMap[xAxisKey]?.scale;
    const yScale = yAxisMap[yAxisKey]?.scale;

    if (!xScale || !yScale) return null;

    const band = typeof yScale.bandwidth === "function" ? yScale.bandwidth() : 0;

    const LEFT_PAD = 14;  // distance left of downside bar end
    const RIGHT_PAD = 14; // distance right of upside bar end

    return (
      <g>
        {data.map((d: any, i: number) => {
          const y = (yScale(d.name) ?? 0) + band / 2;

          const downside = d.downside;
          const upside = d.upside;

          // ✅ Dynamic X positions based on actual bar end
          const downsideX = xScale(downside) - LEFT_PAD; // left of red bar end
          const upsideX = xScale(upside) + RIGHT_PAD;    // right of green bar end

          return (
            <g key={i}>
              {downside !== 0 && downside != null && (
                <text
                  x={downsideX}
                  y={y}
                  textAnchor="end"
                  dominantBaseline="middle"
                  fontSize={12}
                  fill="hsl(var(--foreground))"
                >
                  {formatM(downside)}
                </text>
              )}

              {upside !== 0 && upside != null && (
                <text
                  x={upsideX}
                  y={y}
                  textAnchor="start"
                  dominantBaseline="middle"
                  fontSize={12}
                  fill="hsl(var(--foreground))"
                >
                  {formatM(upside)}
                </text>
              )}
            </g>
          );
        })}
      </g>
    );
  };

  return (
    <div className="flex flex-col h-full">
      <FilterBar
        variant="summary"
        filters={filters}
        onFilterChange={updateFilter}
        horizonOptions={horizonOptions}
        onExport={handleExportPDF}
      />

      <div className="flex-1 p-6 bg-background overflow-auto" ref={chartRef}>
        <div className="bg-card rounded border border-border p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold text-foreground">
              Sensitivity Analysis - {getDisplayHorizon()}
            </h2>
          </div>

          <ResponsiveContainer width="100%" height={520}>
            <BarChart
              data={chartData}
              layout="vertical"
              // ✅ Ensure enough left/right margin so labels never clip
              margin={{ top: 16, right: 240, left: 260, bottom: 24 }}
              barGap={-22}
            >
              <XAxis
                type="number"
                domain={xDomain}
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
                tickFormatter={(v) => `${v >= 0 ? "+" : "-"}$${Math.abs(v)}M`}
              />

              <ReferenceLine
                x={0}
                stroke="hsl(0, 1%, 66%)"
                strokeWidth={2}
                ifOverflow="extendDomain"
              />

              <YAxis
                type="category"
                dataKey="name"
                width={160}
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 13, fill: "hsl(var(--foreground))", fontWeight: 600 }}
              />

              <Bar
                dataKey="downside"
                fill="#ff0000"
                radius={[0, 0, 0, 0]}
                barSize={22}
                isAnimationActive={false}
              />

              <Bar
                dataKey="upside"
                fill="hsl(142, 100%, 38%)"
                radius={[0, 0, 0, 0]}
                barSize={22}
                isAnimationActive={false}
              />

              {/* ✅ Labels drawn in an unclipped layer + dynamic both sides */}
              <Customized component={OutsideLabels} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
