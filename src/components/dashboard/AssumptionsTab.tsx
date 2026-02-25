import { FilterBar } from "./FilterBar";
import { useFilters, monthlyHorizonOptions, metricOptions } from "@/hooks/useFilters";
import { useMemo } from "react";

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
