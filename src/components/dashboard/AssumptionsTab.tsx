import { FilterBar } from "./FilterBar";
import { useFilters, monthlyHorizonOptions, metricOptions } from "@/hooks/useFilters";
import { useMemo } from "react";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  Cell,
  LabelList,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { countries, countryColors, getCountryBreakdown } from "@/lib/countries";
import { cn } from "@/lib/utils";

interface MetricRow {
  scenario: string;
  metric: string;
  lot: string;
  regime: string;
  actualsTill: string;
  values: string[];
}

const TARGET_MONTHS = 36; // Jan'25 ... Dec'27 (36 months)

/** -------------------------
 *  Helpers (extend to Dec'27)
 *  ------------------------- */
const parseFormattedNumber = (val: string) => {
  const clean = val.replace(/[$,%]/g, "").replace(/,/g, "");
  const num = parseFloat(clean);
  return Number.isFinite(num) ? num : null;
};

const formatLike = (template: string, num: number) => {
  if (template.includes("%")) return `${Math.round(num)}%`;

  const hasDollar = template.includes("$");
  const hasComma = template.includes(",");
  const hasDot = template.includes(".");

  if (hasDollar && hasComma) return `$${Math.round(num).toLocaleString()}`;
  if (hasDollar) return `$${Math.round(num)}`;
  if (hasDot) return num.toFixed(2);

  return Math.round(num).toString();
};

// Scales a formatted value series by a factor, preserving the original formatting
// (used to derive Optimistic/Conservative scenarios from Latest Forecast).
const scaleSeries = (values: string[], factor: number): string[] =>
  values.map((v) => {
    const num = parseFormattedNumber(v);
    return num === null ? v : formatLike(v, num * factor);
  });

const extendSeriesToDec27 = (row: MetricRow): MetricRow => {
  const out = [...row.values];
  const last = out[out.length - 1] ?? "-";
  const lastNum = parseFormattedNumber(last);

  // If we can't parse, just pad with last value
  if (lastNum === null) {
    while (out.length < TARGET_MONTHS) out.push(last);
    return { ...row, values: out };
  }

  const metric = row.metric;

  // 1) Flat metrics
  if (metric === "Compliance" || metric === "Dose/Month" || metric === "Access %") {
    while (out.length < TARGET_MONTHS) out.push(last);
    return { ...row, values: out };
  }

  // 2) WAC Price (pattern: change in Jan & Jul)
  if (metric === "WAC Price") {
    const pad = (val: string, n: number) => {
      for (let i = 0; i < n; i++) out.push(val);
    };

    if (out.length < TARGET_MONTHS) {
      // Sep-Dec'26 (4 months) = keep last
      const sepToDec26 = Math.min(4, TARGET_MONTHS - out.length);
      pad(last, sepToDec26);

      // Jan-Jun'27 (6 months) = last + 51
      if (out.length < TARGET_MONTHS) {
        const jan27 = formatLike(last, lastNum + 51);
        pad(jan27, Math.min(6, TARGET_MONTHS - out.length));

        // Jul-Dec'27 (6 months) = jan27 + 52
        if (out.length < TARGET_MONTHS) {
          const jan27Num = parseFormattedNumber(jan27) ?? lastNum + 51;
          const jul27 = formatLike(last, jan27Num + 52);
          pad(jul27, Math.min(6, TARGET_MONTHS - out.length));
        }
      }
    }

    return { ...row, values: out };
  }

  // 3) Discount (keep stable at last observed level)
  if (metric === "Discount") {
    while (out.length < TARGET_MONTHS) out.push(last);
    return { ...row, values: out };
  }

  // 4) Market Share (slow growth: +1pp every ~6 months)
  if (metric === "Market Share") {
    let current = lastNum;
    const template = last;

    while (out.length < TARGET_MONTHS) {
      const idxFromEndOfInput = out.length - row.values.length; // 0..15 for 20->36
      if (idxFromEndOfInput === 4 || idxFromEndOfInput === 10) current += 1; // Jan'27, Jul'27
      out.push(formatLike(template, current));
    }
    return { ...row, values: out };
  }

  // 5) Net Revenue (gentle drift: +1 every 3 months from last)
  if (metric === "Net Revenue") {
    let current = lastNum;
    const template = last;

    while (out.length < TARGET_MONTHS) {
      const k = out.length - row.values.length; // 0..15
      if (k > 0 && k % 3 === 0) current += 1;
      out.push(formatLike(template, current));
    }
    return { ...row, values: out };
  }

  // Fallback
  while (out.length < TARGET_MONTHS) out.push(last);
  return { ...row, values: out };
};

/** ---------------------------------------
 *  Helper to generate variation (unchanged)
 *  --------------------------------------- */
const generateVariation = (baseData: MetricRow[], variationFactor: number): MetricRow[] => {
  return baseData.map((row) => ({
    ...row,
    values: row.values.map((val) => {
      const cleanVal = val.replace(/[$,%]/g, "").replace(/,/g, "");
      const numVal = parseFloat(cleanVal);

      if (isNaN(numVal)) return val;

      const variation = numVal * (variationFactor / 100);
      const newVal = numVal + variation;

      if (val.includes("$") && val.includes(",")) {
        return `$${Math.round(newVal).toLocaleString()}`;
      } else if (val.includes("$")) {
        return `$${Math.round(newVal)}`;
      } else if (val.includes("%")) {
        return `${Math.round(newVal)}%`;
      } else if (val.includes(".")) {
        return newVal.toFixed(2);
      }
      return Math.round(newVal).toString();
    }),
  }));
};

/** ---------------------------------------
 *  Base data for Indication A (RAW 20 pts)
 *  --------------------------------------- */
const indicationADataRaw: MetricRow[] = [
  // Budget 2026
  {
    scenario: "Budget 2026",
    metric: "Market Share",
    lot: "1L",
    regime: "Mono",
    actualsTill: "Actuals till Sep'25",
    values: ["2%", "3%", "3%", "3%", "4%", "4%", "6%", "7%", "7%", "7%", "8%", "9%", "5%", "5%", "5%", "5%", "5%", "5%", "5%", "5%"],
  },
  {
    scenario: "Budget 2026",
    metric: "Market Share",
    lot: "1L",
    regime: "Combo",
    actualsTill: "Actuals till Sep'25",
    values: ["4%", "5%", "5%", "5%", "6%", "6%", "8%", "9%", "9%", "9%", "10%", "11%", "7%", "7%", "7%", "7%", "7%", "7%", "7%", "7%"],
  },
  {
    scenario: "Budget 2026",
    metric: "Compliance",
    lot: "",
    regime: "",
    actualsTill: "Actuals till Sep'25",
    values: ["0.85", "0.85", "0.85", "0.85", "0.85", "0.85", "0.85", "0.85", "0.85", "0.85", "0.85", "0.85", "0.85", "0.85", "0.85", "0.85", "0.85", "0.85", "0.85", "0.85"],
  },
  {
    scenario: "Budget 2026",
    metric: "Dose/Month",
    lot: "",
    regime: "",
    actualsTill: "Actuals till Sep'25",
    values: ["4.1", "4.1", "4.1", "4.1", "4.1", "4.1", "4.1", "4.1", "4.1", "4.1", "4.1", "4.1", "4.1", "4.1", "4.1", "4.1", "4.1", "4.1", "4.1", "4.1"],
  },
  {
    scenario: "Budget 2026",
    metric: "Access %",
    lot: "",
    regime: "",
    actualsTill: "Actuals till Sep'25",
    values: ["100%", "100%", "100%", "100%", "100%", "100%", "100%", "100%", "100%", "100%", "100%", "100%", "100%", "100%", "100%", "100%", "100%", "100%", "100%", "100%"],
  },
  {
    scenario: "Budget 2026",
    metric: "WAC Price",
    lot: "",
    regime: "",
    actualsTill: "Actuals till Sep'25",
    values: ["2513", "2513", "2513", "2513", "2513", "2513", "2564", "2564", "2564", "2564", "2564", "2564", "2615", "2615", "2615", "2615", "2615", "2615", "2667", "2667"],
  },
  {
    scenario: "Budget 2026",
    metric: "Discount",
    lot: "",
    regime: "",
    actualsTill: "Actuals till Sep'25",
    values: ["0.2", "0.2", "0.2", "0.2", "0.2", "0.2", "0.19", "0.19", "0.19", "0.19", "0.19", "0.19", "0.2", "0.2", "0.2", "0.2", "0.2", "0.2", "0.21", "0.21"],
  },
  {
    scenario: "Budget 2026",
    metric: "Net Revenue",
    lot: "",
    regime: "",
    actualsTill: "Actuals till Sep'25",
    values: ["$73", "$65", "$70", "$71", "$71", "$72", "$77", "$74", "$77", "$82", "$75", "$91", "$84", "$73", "$77", "$75", "$73", "$72", "$74", "$70"],
  },

  // LBE 2026
  {
    scenario: "LBE 2026",
    metric: "Market Share",
    lot: "1L",
    regime: "Mono",
    actualsTill: "Actuals till Sep'25",
    values: ["2%", "2%", "2%", "3%", "4%", "5%", "7%", "7%", "7%", "8%", "8%", "10%", "5%", "5%", "5%", "5%", "5%", "5%", "5%", "5%"],
  },
  {
    scenario: "LBE 2026",
    metric: "Market Share",
    lot: "1L",
    regime: "Combo",
    actualsTill: "Actuals till Sep'25",
    values: ["4%", "4%", "4%", "5%", "6%", "7%", "9%", "9%", "9%", "10%", "11%", "13%", "8%", "8%", "8%", "8%", "8%", "8%", "8%", "8%"],
  },
  {
    scenario: "LBE 2026",
    metric: "Compliance",
    lot: "",
    regime: "",
    actualsTill: "Actuals till Sep'25",
    values: ["85%", "85%", "85%", "85%", "85%", "85%", "85%", "85%", "85%", "85%", "85%", "85%", "85%", "85%", "85%", "85%", "85%", "85%", "85%", "85%"],
  },
  {
    scenario: "LBE 2026",
    metric: "Dose/Month",
    lot: "",
    regime: "",
    actualsTill: "Actuals till Sep'25",
    values: ["4.1", "4.1", "4.1", "4.1", "4.1", "4.1", "4.1", "4.1", "4.1", "4.1", "4.1", "4.1", "4.1", "4.1", "4.1", "4.1", "4.1", "4.1", "4.1", "4.1"],
  },
  {
    scenario: "LBE 2026",
    metric: "Access %",
    lot: "",
    regime: "",
    actualsTill: "Actuals till Sep'25",
    values: ["100%", "100%", "100%", "100%", "100%", "100%", "100%", "100%", "100%", "100%", "100%", "100%", "100%", "100%", "100%", "100%", "100%", "100%", "100%", "100%"],
  },
  {
    scenario: "LBE 2026",
    metric: "WAC Price",
    lot: "",
    regime: "",
    actualsTill: "Actuals till Sep'25",
    values: ["$2,513", "$2,513", "$2,513", "$2,513", "$2,513", "$2,513", "$2,564", "$2,564", "$2,564", "$2,564", "$2,564", "$2,564", "$2,615", "$2,615", "$2,615", "$2,615", "$2,615", "$2,615", "$2,667", "$2,667"],
  },
  {
    scenario: "LBE 2026",
    metric: "Discount",
    lot: "",
    regime: "",
    actualsTill: "Actuals till Sep'25",
    values: ["20%", "20%", "20%", "20%", "20%", "20%", "20%", "20%", "20%", "20%", "20%", "20%", "21%", "21%", "21%", "21%", "21%", "21%", "21%", "21%"],
  },
  {
    scenario: "LBE 2026",
    metric: "Net Revenue",
    lot: "",
    regime: "",
    actualsTill: "Actuals till Sep'25",
    values: ["$73", "$65", "$70", "$71", "$71", "$72", "$77", "$74", "$79", "$83", "$73", "$90", "$82", "$79", "$80", "$77", "$74", "$72", "$76", "$79"],
  },
];

/** ✅ THIS is the key integration:
 *  Extend ALL rows to 36 months (Dec'27)
 */
const indicationAData: MetricRow[] = indicationADataRaw.map(extendSeriesToDec27);

// Now generate B/C off the extended base (so they also go to Dec'27)
const indicationBData = generateVariation(indicationAData, 5);
const indicationCData = generateVariation(indicationAData, -3);

// Metric name to value mapping for filtering
const metricValueMap: Record<string, string> = {
  "net-revenue": "Net Revenue",
  "market-share": "Market Share",
  "compliance": "Compliance",
  "dose-month": "Dose/Month",
  "access-percent": "Access %",
  "wac-price": "WAC Price",
  "discount": "Discount",
};

// Data by brand and indication
const baseTableData: Record<string, Record<string, MetricRow[]>> = {
  "brand-a": {
    "indication-a": indicationAData,
    "indication-b": indicationBData,
    "indication-c": indicationCData,
    "all": [...indicationAData],
  },
  "brand-b": {
    "indication-a": generateVariation(indicationAData, -3),
    "indication-b": generateVariation(indicationAData, 2),
    "indication-c": generateVariation(indicationAData, -1),
    "all": generateVariation(indicationAData, -3),
  },
  "brand-c": {
    "indication-a": generateVariation(indicationAData, 4),
    "indication-b": generateVariation(indicationAData, -2),
    "indication-c": generateVariation(indicationAData, 3),
    "all": generateVariation(indicationAData, 4),
  },
};

export function AssumptionsTab() {
  const { filters, updateFilter, horizonOptions, getDisplayHorizon, getBrandLabel } = useFilters("assumptions");

  const { tableData, tableMonths } = useMemo(() => {
    const brandData =
      baseTableData[filters.brand]?.[filters.indication] || baseTableData["brand-a"]["indication-a"];

    const startIdx = monthlyHorizonOptions.findIndex((o) => o.value === filters.horizonStart);
    const endIdx = monthlyHorizonOptions.findIndex((o) => o.value === filters.horizonEnd);

    let months: string[] = [];
    let filteredData: MetricRow[] = [];

    if (filters.granularity === "annually") {
      const startYear = parseInt(filters.horizonStart);
      const endYear = parseInt(filters.horizonEnd);

      months = [];
      for (let year = startYear; year <= endYear; year++) months.push(year.toString());

      filteredData = brandData.map((row) => ({
        ...row,
        values: months.map((year) => {
          const yearShort = year.slice(-2);
          const monthIndices = monthlyHorizonOptions
            .map((m, i) => ({ ...m, idx: i }))
            .filter((m) => m.label.includes(yearShort));

          if (monthIndices.length > 0 && row.values[monthIndices[0].idx]) return row.values[monthIndices[0].idx];
          return "-";
        }),
      }));
    } else {
      months = monthlyHorizonOptions.slice(startIdx, endIdx + 1).map((o) => o.label);
      filteredData = brandData.map((row) => ({
        ...row,
        values: row.values.slice(startIdx, endIdx + 1),
      }));
    }

    if (filters.scenarios.length > 0 && filters.scenarios.length < 2) {
      const scenarioMap: Record<string, string> = { budget2026: "Budget 2026", lbe2026: "LBE 2026" };
      const selectedScenario = scenarioMap[filters.scenarios[0]];
      if (selectedScenario) filteredData = filteredData.filter((row) => row.scenario === selectedScenario);
    }

    if (filters.metrics.length > 0 && filters.metrics.length < metricOptions.length) {
      const selectedMetricNames = filters.metrics.map((m) => metricValueMap[m]).filter(Boolean);
      filteredData = filteredData.filter((row) => selectedMetricNames.includes(row.metric));
    }

    if (filters.line !== "all") {
      const lineLabel = filters.line.toUpperCase();
      filteredData = filteredData.map((row) => ({
        ...row,
        lot: row.lot === "1L" ? lineLabel : row.lot,
      }));
    }

    return { tableData: filteredData, tableMonths: months };
  }, [filters]);

  const budget2026Rows = tableData.filter((row) => row.scenario === "Budget 2026");
  const lbe2026Rows = tableData.filter((row) => row.scenario === "LBE 2026");

  // Net Revenue scenario comparison: Budget & Latest Forecast (LBE) come from the base
  // data; Optimistic/Conservative are derived variants of Latest Forecast for the
  // scenario visualization panels above the detailed table.
  const scenarioSeries = useMemo(() => {
    const brandData =
      baseTableData[filters.brand]?.[filters.indication] || baseTableData["brand-a"]["indication-a"];
    const budgetRow = brandData.find((r) => r.metric === "Net Revenue" && r.scenario === "Budget 2026");
    const lbeRow = brandData.find((r) => r.metric === "Net Revenue" && r.scenario === "LBE 2026");
    if (!budgetRow || !lbeRow) return null;

    const startIdx = monthlyHorizonOptions.findIndex((o) => o.value === filters.horizonStart);
    const endIdx = monthlyHorizonOptions.findIndex((o) => o.value === filters.horizonEnd);

    let months: string[] = [];
    let budgetValues: string[] = [];
    let lbeValues: string[] = [];

    if (filters.granularity === "annually") {
      const startYear = parseInt(filters.horizonStart, 10);
      const endYear = parseInt(filters.horizonEnd, 10);

      for (let year = startYear; year <= endYear; year++) {
        const yearShort = year.toString().slice(-2);
        const idxList = monthlyHorizonOptions
          .map((m, i) => ({ ...m, idx: i }))
          .filter((m) => m.label.includes(yearShort));
        if (idxList.length === 0) continue;

        const sum = (row: MetricRow) =>
          idxList.reduce((total, m) => total + (parseFormattedNumber(row.values[m.idx]) ?? 0), 0);

        months.push(year.toString());
        budgetValues.push(formatLike(budgetRow.values[0], sum(budgetRow)));
        lbeValues.push(formatLike(lbeRow.values[0], sum(lbeRow)));
      }
    } else {
      months = monthlyHorizonOptions.slice(startIdx, endIdx + 1).map((o) => o.label);
      budgetValues = budgetRow.values.slice(startIdx, endIdx + 1);
      lbeValues = lbeRow.values.slice(startIdx, endIdx + 1);
    }

    const optimisticValues = scaleSeries(lbeValues, 1.15);
    const conservativeValues = scaleSeries(lbeValues, 0.8);

    const chartData = months.map((month, i) => ({
      month,
      budget: parseFormattedNumber(budgetValues[i]) ?? 0,
      forecast: parseFormattedNumber(lbeValues[i]) ?? 0,
      optimistic: parseFormattedNumber(optimisticValues[i]) ?? 0,
      conservative: parseFormattedNumber(conservativeValues[i]) ?? 0,
    }));

    const sumOf = (values: string[]) =>
      values.reduce((total, v) => total + (parseFormattedNumber(v) ?? 0), 0);

    const totals = {
      budget: sumOf(budgetValues),
      forecast: sumOf(lbeValues),
      optimistic: sumOf(optimisticValues),
      conservative: sumOf(conservativeValues),
    };

    const geoBreakdown = {
      budget: getCountryBreakdown(totals.budget, "assumptions-budget", "net-revenue"),
      forecast: getCountryBreakdown(totals.forecast, "assumptions-forecast", "net-revenue"),
      optimistic: getCountryBreakdown(totals.optimistic, "assumptions-optimistic", "net-revenue"),
      conservative: getCountryBreakdown(totals.conservative, "assumptions-conservative", "net-revenue"),
    };

    return { chartData, totals, geoBreakdown };
  }, [filters.brand, filters.indication, filters.granularity, filters.horizonStart, filters.horizonEnd]);

  const summaryRows = useMemo(() => {
    if (!scenarioSeries) return [];
    const { totals } = scenarioSeries;
    const order: { key: keyof typeof totals; label: string }[] = [
      { key: "optimistic", label: "Optimistic" },
      { key: "forecast", label: "Latest Forecast" },
      { key: "budget", label: "Budget" },
      { key: "conservative", label: "Conservative" },
    ];

    return order.map(({ key, label }) => {
      const value = totals[key];
      const deltaAbs = key === "budget" ? 0 : value - totals.budget;
      const deltaPct = key === "budget" || totals.budget === 0 ? 0 : (deltaAbs / totals.budget) * 100;
      return { key, label, value, deltaAbs, deltaPct };
    });
  }, [scenarioSeries]);

  const geoRows = useMemo(() => {
    if (!scenarioSeries) return [];
    const { geoBreakdown } = scenarioSeries;
    return countries.map((c) => {
      const budget = geoBreakdown.budget[c];
      const forecast = geoBreakdown.forecast[c];
      const vsBudgetPct = budget !== 0 ? ((forecast - budget) / budget) * 100 : 0;
      return {
        country: c,
        budget,
        forecast,
        optimistic: geoBreakdown.optimistic[c],
        conservative: geoBreakdown.conservative[c],
        vsBudgetPct,
      };
    });
  }, [scenarioSeries]);

  // Top revenue drivers, expressed as a % swing of the current Latest Forecast total
  // so the bars scale with whichever brand/indication/horizon is selected.
  const topDrivers = useMemo(() => {
    if (!scenarioSeries) return [];
    const base = scenarioSeries.totals.forecast;
    const drivers = [
      { name: "Market Growth", pct: 0.08 },
      { name: "Competition", pct: -0.045 },
      { name: "Pricing", pct: 0.03 },
      { name: "Patient Share", pct: 0.022 },
      { name: "Access", pct: -0.015 },
    ];
    return drivers.map((d) => ({ name: d.name, impact: Math.round(base * d.pct) }));
  }, [scenarioSeries]);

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

  return (
    <div className="flex flex-col h-full">
      <FilterBar variant="assumptions" filters={filters} onFilterChange={updateFilter} horizonOptions={horizonOptions} onExport={handleExportPDF}/>

      <div className="flex-1 p-6 bg-background overflow-auto">
        {scenarioSeries && (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 mb-4">
              {/* Scenario Comparison */}
              <div className="lg:col-span-3 bg-card rounded border border-border p-4">
                <h3 className="text-sm font-semibold text-foreground uppercase tracking-wide mb-3">
                  Scenario Comparison – Net Revenue
                </h3>
                <ResponsiveContainer width="100%" height={280}>
                  <LineChart data={scenarioSeries.chartData} margin={{ top: 10, right: 20, left: 10, bottom: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis
                      dataKey="month"
                      tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                      tickLine={{ stroke: "hsl(var(--border))" }}
                    />
                    <YAxis
                      tickFormatter={(v) => `$${v}`}
                      tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                      tickLine={{ stroke: "hsl(var(--border))" }}
                    />
                    <Tooltip
                      formatter={(value: number, name: string) => [`$${value}`, name]}
                      contentStyle={{
                        backgroundColor: "hsl(var(--card))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "4px",
                      }}
                    />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="budget"
                      name="Budget"
                      stroke="hsl(var(--muted-foreground))"
                      strokeDasharray="5 3"
                      strokeWidth={2}
                      dot={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="forecast"
                      name="Latest Forecast"
                      stroke="hsl(var(--chart-primary))"
                      strokeWidth={2}
                      dot={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="optimistic"
                      name="Optimistic"
                      stroke="hsl(var(--chart-increase))"
                      strokeWidth={2}
                      dot={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="conservative"
                      name="Conservative"
                      stroke="hsl(var(--chart-decrease))"
                      strokeWidth={2}
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              {/* Scenario Summary */}
              <div className="lg:col-span-2 bg-card rounded border border-border p-4">
                <h3 className="text-sm font-semibold text-foreground uppercase tracking-wide mb-3">
                  Scenario Summary ({getDisplayHorizon()})
                </h3>
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border text-muted-foreground">
                      <th className="text-left py-2 font-medium">Scenario</th>
                      <th className="text-right py-2 font-medium">Forecast</th>
                      <th className="text-right py-2 font-medium">vs Budget ($)</th>
                      <th className="text-right py-2 font-medium">vs Budget (%)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summaryRows.map((row) => (
                      <tr
                        key={row.key}
                        className={cn(
                          "border-b border-border/50",
                          row.key === "forecast" && "bg-primary/5 font-medium"
                        )}
                      >
                        <td className="py-2 text-foreground">{row.label}</td>
                        <td className="py-2 text-right text-foreground">${row.value.toLocaleString()}</td>
                        <td
                          className={cn(
                            "py-2 text-right",
                            row.key === "budget"
                              ? "text-muted-foreground"
                              : row.deltaAbs >= 0
                              ? "text-[hsl(var(--chart-increase))]"
                              : "text-[hsl(var(--chart-decrease))]"
                          )}
                        >
                          {row.key === "budget"
                            ? "-"
                            : `${row.deltaAbs >= 0 ? "+" : ""}$${row.deltaAbs.toLocaleString()}`}
                        </td>
                        <td
                          className={cn(
                            "py-2 text-right",
                            row.key === "budget"
                              ? "text-muted-foreground"
                              : row.deltaPct >= 0
                              ? "text-[hsl(var(--chart-increase))]"
                              : "text-[hsl(var(--chart-decrease))]"
                          )}
                        >
                          {row.key === "budget" ? "-" : `${row.deltaPct >= 0 ? "+" : ""}${row.deltaPct.toFixed(1)}%`}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 mb-6">
              {/* Geographic Scenario Exposure */}
              <div className="lg:col-span-3 bg-card rounded border border-border p-4 overflow-x-auto">
                <h3 className="text-sm font-semibold text-foreground uppercase tracking-wide mb-3">
                  Geographic Scenario Exposure
                </h3>
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border text-muted-foreground">
                      <th className="text-left py-2 font-medium">Market</th>
                      <th className="text-right py-2 font-medium">Budget</th>
                      <th className="text-right py-2 font-medium">Latest Forecast</th>
                      <th className="text-right py-2 font-medium">Optimistic</th>
                      <th className="text-right py-2 font-medium">Conservative</th>
                      <th className="text-right py-2 font-medium">vs Budget (%)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {geoRows.map((row) => (
                      <tr key={row.country} className="border-b border-border/50">
                        <td className="py-2 text-foreground">
                          <span className="inline-flex items-center gap-2 whitespace-nowrap">
                            <span
                              className="h-2.5 w-2.5 rounded-full inline-block"
                              style={{ backgroundColor: countryColors[row.country] }}
                            />
                            {row.country}
                          </span>
                        </td>
                        <td className="py-2 text-right text-foreground">${row.budget.toLocaleString()}</td>
                        <td className="py-2 text-right text-foreground">${row.forecast.toLocaleString()}</td>
                        <td className="py-2 text-right text-foreground">${row.optimistic.toLocaleString()}</td>
                        <td className="py-2 text-right text-foreground">${row.conservative.toLocaleString()}</td>
                        <td
                          className={cn(
                            "py-2 text-right",
                            row.vsBudgetPct >= 0
                              ? "text-[hsl(var(--chart-increase))]"
                              : "text-[hsl(var(--chart-decrease))]"
                          )}
                        >
                          {row.vsBudgetPct >= 0 ? "+" : ""}
                          {row.vsBudgetPct.toFixed(1)}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Top Drivers */}
              <div className="lg:col-span-2 bg-card rounded border border-border p-4">
                <h3 className="text-sm font-semibold text-foreground uppercase tracking-wide mb-3">
                  Top Drivers (by Impact)
                </h3>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={topDrivers} layout="vertical" margin={{ top: 5, right: 40, left: 10, bottom: 5 }}>
                    <XAxis
                      type="number"
                      tickFormatter={(v) => `$${v}`}
                      tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={100}
                      tick={{ fontSize: 11, fill: "hsl(var(--foreground))" }}
                    />
                    <Tooltip
                      formatter={(value: number) => [`${value >= 0 ? "+" : ""}$${value}`, "Impact"]}
                      contentStyle={{
                        backgroundColor: "hsl(var(--card))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "4px",
                      }}
                    />
                    <Bar dataKey="impact" radius={[0, 4, 4, 0]}>
                      {topDrivers.map((d, i) => (
                        <Cell
                          key={i}
                          fill={d.impact >= 0 ? "hsl(var(--chart-increase))" : "hsl(var(--chart-decrease))"}
                        />
                      ))}
                      <LabelList
                        dataKey="impact"
                        position="right"
                        formatter={(v: number) => `${v >= 0 ? "+" : ""}$${v}`}
                        style={{ fill: "hsl(var(--foreground))", fontSize: 11 }}
                      />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </>
        )}

        <div className="mb-4">
          <h2 className="text-lg font-semibold text-foreground">
            Assumptions - {getBrandLabel()} - {getIndicationLabel()} ({getDisplayHorizon()})
          </h2>
        </div>

        <div className="bg-card rounded border border-border overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-dashboard-table-header text-dashboard-table-header-foreground">
                <th className="px-2 py-2 text-left font-semibold sticky left-0 bg-dashboard-table-header z-10">
                  Scenario
                </th>
                <th className="px-2 py-2 text-left font-semibold">Metric</th>
                <th className="px-2 py-2 text-center font-semibold border-b border-dashboard-table-header-foreground/30">
                  LoT
                </th>
                <th className="px-2 py-2 text-center font-semibold">Regime</th>
                <th className="px-2 py-2 text-center font-semibold">Actuals till</th>
                {tableMonths.map((month) => (
                  <th key={month} className="px-2 py-2 text-center font-semibold whitespace-nowrap">
                    {month}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {budget2026Rows.length > 0 &&
                budget2026Rows.map((row, idx) => (
                  <tr key={`jun-${idx}`} className={idx % 2 === 0 ? "bg-card" : "bg-muted/30"}>
                    {idx === 0 ? (
                      <td
                        rowSpan={budget2026Rows.length}
                        className="px-2 py-2 font-medium text-foreground sticky left-0 bg-inherit border-r border-border align-top"
                      >
                        {row.scenario}
                      </td>
                    ) : null}
                    <td className="px-2 py-2 text-foreground whitespace-nowrap">{row.metric}</td>
                    <td className="px-2 py-2 text-center text-muted-foreground">{row.lot}</td>
                    <td className="px-2 py-2 text-center text-muted-foreground">{row.regime}</td>
                    <td className="px-2 py-2 text-center text-muted-foreground text-xs whitespace-nowrap">
                      {row.actualsTill}
                    </td>
                    {row.values.map((value, i) => (
                      <td key={i} className="px-2 py-2 text-center text-foreground whitespace-nowrap">
                        {value}
                      </td>
                    ))}
                  </tr>
                ))}

              {budget2026Rows.length > 0 && lbe2026Rows.length > 0 && <tr className="h-2 bg-border/50" />}

              {lbe2026Rows.length > 0 &&
                lbe2026Rows.map((row, idx) => (
                  <tr key={`nov-${idx}`} className={idx % 2 === 0 ? "bg-card" : "bg-muted/30"}>
                    {idx === 0 ? (
                      <td
                        rowSpan={lbe2026Rows.length}
                        className="px-2 py-2 font-medium text-foreground sticky left-0 bg-inherit border-r border-border align-top"
                      >
                        {row.scenario}
                      </td>
                    ) : null}
                    <td className="px-2 py-2 text-foreground whitespace-nowrap">{row.metric}</td>
                    <td className="px-2 py-2 text-center text-muted-foreground">{row.lot}</td>
                    <td className="px-2 py-2 text-center text-muted-foreground">{row.regime}</td>
                    <td className="px-2 py-2 text-center text-muted-foreground text-xs whitespace-nowrap">
                      {row.actualsTill}
                    </td>
                    {row.values.map((value, i) => (
                      <td key={i} className="px-2 py-2 text-center text-foreground whitespace-nowrap">
                        {value}
                      </td>
                    ))}
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
