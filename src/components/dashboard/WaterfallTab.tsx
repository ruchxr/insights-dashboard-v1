import { FilterBar } from "./FilterBar";
import { WaterfallDrilldown } from "./WaterfallDrilldown";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, LabelList, Cell } from "recharts";
import { useFilters } from "@/hooks/useFilters";
import { useMemo, useState, useRef } from "react";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import { ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import * as XLSX from "xlsx";

// Base waterfall data for different brands and metrics
const baseWaterfallData = {
  "brand-a": {
    "total-demand": {
      "budget2026-lbe2026": [
        { name: "Budget 2026", value: 215.8, type: "base" },
        { name: "Demand", value: 37.4, type: "increase" },
        { name: "Inventory & Pricing", value: -5.2, type: "decrease" },
        { name: "LBE 2026", value: 248.0, type: "base" },
      ],
      "lbe2026-budget2026": [
        { name: "LBE 2026", value: 248.0, type: "base" },
        { name: "Demand", value: -37.4, type: "decrease" },
        { name: "Inventory & Pricing", value: 5.2, type: "increase" },
        { name: "Budget 2026", value: 215.8, type: "base" },
      ],
    },
    "net-revenue": {
      "budget2026-lbe2026": [
        { name: "Budget 2026", value: 180.5, type: "base" },
        { name: "Volume Growth", value: 25.3, type: "increase" },
        { name: "Price Impact", value: -8.1, type: "decrease" },
        { name: "LBE 2026", value: 197.7, type: "base" },
      ],
      "lbe2026-budget2026": [
        { name: "LBE 2026", value: 197.7, type: "base" },
        { name: "Volume Growth", value: -25.3, type: "decrease" },
        { name: "Price Impact", value: 8.1, type: "increase" },
        { name: "Budget 2026", value: 180.5, type: "base" },
      ],
    },
  },
  "brand-b": {
    "total-demand": {
      "budget2026-lbe2026": [
        { name: "Budget 2026", value: 145.2, type: "base" },
        { name: "Demand", value: 22.8, type: "increase" },
        { name: "Inventory & Pricing", value: -3.5, type: "decrease" },
        { name: "LBE 2026", value: 164.5, type: "base" },
      ],
      "lbe2026-budget2026": [
        { name: "LBE 2026", value: 164.5, type: "base" },
        { name: "Demand", value: -22.8, type: "decrease" },
        { name: "Inventory & Pricing", value: 3.5, type: "increase" },
        { name: "Budget 2026", value: 145.2, type: "base" },
      ],
    },
    "net-revenue": {
      "budget2026-lbe2026": [
        { name: "Budget 2026", value: 120.3, type: "base" },
        { name: "Volume Growth", value: 18.5, type: "increase" },
        { name: "Price Impact", value: -5.2, type: "decrease" },
        { name: "LBE 2026", value: 133.6, type: "base" },
      ],
      "lbe2026-budget2026": [
        { name: "LBE 2026", value: 133.6, type: "base" },
        { name: "Volume Growth", value: -18.5, type: "decrease" },
        { name: "Price Impact", value: 5.2, type: "increase" },
        { name: "Budget 2026", value: 120.3, type: "base" },
      ],
    },
  },
  "brand-c": {
    "total-demand": {
      "budget2026-lbe2026": [
        { name: "Budget 2026", value: 320.5, type: "base" },
        { name: "Demand", value: 48.2, type: "increase" },
        { name: "Inventory & Pricing", value: -12.3, type: "decrease" },
        { name: "LBE 2026", value: 356.4, type: "base" },
      ],
      "lbe2026-budget2026": [
        { name: "LBE 2026", value: 356.4, type: "base" },
        { name: "Demand", value: -48.2, type: "decrease" },
        { name: "Inventory & Pricing", value: 12.3, type: "increase" },
        { name: "Budget 2026", value: 320.5, type: "base" },
      ],
    },
    "net-revenue": {
      "budget2026-lbe2026": [
        { name: "Budget 2026", value: 275.8, type: "base" },
        { name: "Volume Growth", value: 42.1, type: "increase" },
        { name: "Price Impact", value: -15.5, type: "decrease" },
        { name: "LBE 2026", value: 302.4, type: "base" },
      ],
      "lbe2026-budget2026": [
        { name: "LBE 2026", value: 302.4, type: "base" },
        { name: "Volume Growth", value: -42.1, type: "decrease" },
        { name: "Price Impact", value: 15.5, type: "increase" },
        { name: "Budget 2026", value: 275.8, type: "base" },
      ],
    },
  },
};

export function WaterfallTab() {
  const { filters, updateFilter, horizonOptions, getBrandLabel, getMetricLabel, getDisplayHorizon } =
    useFilters("waterfall");
  const [showDrilldown, setShowDrilldown] = useState(false);
  const chartRef = useRef<HTMLDivElement>(null);

  const { chartData, yDomain } = useMemo(() => {
    const brandData =
      baseWaterfallData[filters.brand as keyof typeof baseWaterfallData] || baseWaterfallData["brand-a"];
    const metricData = brandData[filters.metric as keyof typeof brandData] || brandData["total-demand"];

    const scenarioKey = `${filters.scenarioFrom}-${filters.scenarioTo}` as keyof typeof metricData;
    const data = metricData[scenarioKey] || metricData["budget2026-lbe2026"];

    const startMonth = filters.horizonStart;
    const endMonth = filters.horizonEnd;
    const monthsCount =
      horizonOptions.findIndex((o) => o.value === endMonth) -
        horizonOptions.findIndex((o) => o.value === startMonth) +
      1;
    const scaleFactor = 0.8 + Math.min(monthsCount, 12) * 0.02;

    const scaled = data.map((d) => ({
      ...d,
      value: Math.round(d.value * scaleFactor * 10) / 10,
    }));

    // Build waterfall: offset (invisible) + bar (visible)
    let running = 0;

    const wf = scaled.map((d, idx) => {
      const isBase = d.type === "base";
      const isFirst = idx === 0;
      const isLast = idx === scaled.length - 1;

      if (isBase) {
        if (isFirst) running = d.value;
        if (isLast) running = d.value;

        return {
          name: d.name,
          type: "base" as const,
          offset: 0,
          bar: d.value,
          labelValue: d.value,
        };
      }

      const prev = running;
      const next = prev + d.value;
      const isDecrease = d.value < 0;

      const offset = isDecrease ? next : prev;
      const bar = Math.abs(d.value);

      running = next;

      return {
        name: d.name,
        type: isDecrease ? ("decrease" as const) : ("increase" as const),
        offset,
        bar,
        labelValue: bar, // screenshot shows absolute value for delta labels
      };
    });

    // Y domain based on running totals for nicer padding
    const totals: number[] = [];
    let t = 0;
    scaled.forEach((d, i) => {
      if (d.type === "base") {
        t = d.value;
      } else {
        t = t + d.value;
      }
      totals.push(t);
    });

    const minY = Math.min(...totals);
    const maxY = Math.max(...totals);
    const pad = Math.max((maxY - minY) * 0.15, 10);

    return {
      chartData: wf,
      yDomain: [Math.floor(minY - pad), Math.ceil(maxY + pad)] as [number, number],
    };
  }, [filters, horizonOptions]);

  const getScenarioLabel = (scenario: string | undefined) => {
    switch (scenario) {
      case "budget2026":
        return "Budget 2026";
      case "lbe2026":
        return "LBE 2026";
      default:
        return "Budget 2026";
    }
  };

  const getIndicationLabel = () => {
    switch (filters.indication) {
      case "indication-a":
        return "MS";
      case "indication-b":
        return "CIDP";
      case "indication-c":
        return "Others";
      case "all":
        return "All";
      default:
        return "MS";
    }
  };

  const handleDrilldown = () => setShowDrilldown(true);

  const handleExportPDF = async () => {
      try {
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

  if (showDrilldown) {
    return <WaterfallDrilldown onBack={() => setShowDrilldown(false)} filters={filters} getBrandLabel={getBrandLabel} />;
  }

  const valueLabel = (v: any) => `$${Number(v).toFixed(1)}`;

  const getFill = (t: "base" | "increase" | "decrease") => {
    if (t === "base") return "hsl(var(--chart-base))";
    if (t === "decrease") return "hsl(var(--chart-decrease))";
    return "hsl(var(--chart-increase))";
  };

  return (
    <div className="flex flex-col h-full">
      <FilterBar
        variant="waterfall"
        filters={filters}
        onFilterChange={updateFilter}
        horizonOptions={horizonOptions}
        onExport={handleExportPDF}
      />

      <div className="flex-1 p-6 bg-background overflow-auto">
        <div className="bg-card rounded border border-border p-6" ref={chartRef}>
          <div className="flex items-center justify-between mb-6">
            <div className="flex-1" />
            <h2 className="text-xl font-semibold text-center text-foreground">
              Bridge Analysis – {getBrandLabel()} - {getIndicationLabel()} - {getMetricLabel()} |{" "}
              {getScenarioLabel(filters.scenarioFrom)} vs {getScenarioLabel(filters.scenarioTo)} | {getDisplayHorizon()}
            </h2>
            <div className="flex-1 flex justify-end">
              {/* Bigger icon */}
              <Button
                variant="ghost"
                size="icon"
                onClick={handleDrilldown}
                className="h-12 w-12 flex items-center justify-center text-primary hover:text-primary/80 bg-blue-100 hover:bg-blue-100"
                title="View Demand Breakdown"
              >
                <ArrowUpRight className="h-24 w-24" />
              </Button>
            </div>
          </div>

          <ResponsiveContainer width="100%" height={420}>
            <BarChart data={chartData} margin={{ top: 16, right: 24, left: 24, bottom: 24 }}>
              <XAxis
                dataKey="name"
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
              />

              <YAxis
                domain={yDomain}
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
                tickFormatter={(v) => `$${Number(v).toFixed(1)}`}
              />

              {/* Invisible offset stack to float bars */}
              <Bar dataKey="offset" stackId="wf" fill="transparent" isAnimationActive={false} />

              {/* Visible bar */}
              <Bar dataKey="bar" stackId="wf" radius={0} isAnimationActive={false}>
                {chartData.map((row: any, i: number) => (
                  <Cell key={`cell-${i}`} fill={getFill(row.type)} />
                ))}

                {/* Label inside bar (like screenshot) */}
                <LabelList
                  dataKey="labelValue"
                  position="top"
                  formatter={valueLabel}
                  offset={6}
                  style={{
                    fill: "hsl(var(--foreground))",
                    fontSize: 12,
                    fontWeight: 500,
                  }}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
