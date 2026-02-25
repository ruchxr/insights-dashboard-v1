import { useState, useCallback, useMemo } from "react";

export interface FilterState {
  brand: string;
  indication: string;
  metric: string;
  metrics: string[];
  line: string;
  scenario: string;
  scenarios: string[];
  scenarioFrom?: string;
  scenarioTo?: string;
  granularity: string;
  horizonStart: string;
  horizonEnd: string;
}

export const indicationOptions = [
  { value: "indication-a", label: "MS" },
  { value: "indication-b", label: "CIDP" },
  { value: "indication-c", label: "Others" },
  { value: "all", label: "All" },
];

export const metricOptions = [
  { value: "net-revenue", label: "Net Revenue" },
  { value: "market-share", label: "Market Share" },
  { value: "compliance", label: "Compliance" },
  { value: "dose-month", label: "Dose/Month" },
  { value: "access-percent", label: "Access %" },
  { value: "wac-price", label: "WAC Price" },
  { value: "discount", label: "Discount" },
];

export const scenarioOptions = [
  { value: "budget2026", label: "Budget 2026" },
  { value: "lbe2026", label: "LBE 2026" },
];

export const monthlyHorizonOptions = [
  { value: "jan-25", label: "Jan-25" },
  { value: "feb-25", label: "Feb-25" },
  { value: "mar-25", label: "Mar-25" },
  { value: "apr-25", label: "Apr-25" },
  { value: "may-25", label: "May-25" },
  { value: "jun-25", label: "Jun-25" },
  { value: "jul-25", label: "Jul-25" },
  { value: "aug-25", label: "Aug-25" },
  { value: "sep-25", label: "Sep-25" },
  { value: "oct-25", label: "Oct-25" },
  { value: "nov-25", label: "Nov-25" },
  { value: "dec-25", label: "Dec-25" },
  { value: "jan-26", label: "Jan-26" },
  { value: "feb-26", label: "Feb-26" },
  { value: "mar-26", label: "Mar-26" },
  { value: "apr-26", label: "Apr-26" },
  { value: "may-26", label: "May-26" },
  { value: "jun-26", label: "Jun-26" },
  { value: "jul-26", label: "Jul-26" },
  { value: "aug-26", label: "Aug-26" },
  { value: "sep-26", label: "Sep-26" },
  { value: "oct-26", label: "Oct-26" },
  { value: "nov-26", label: "Nov-26" },
  { value: "dec-26", label: "Dec-26" },
  { value: "jan-27", label: "Jan-27" },
  { value: "feb-27", label: "Feb-27" },
  { value: "mar-27", label: "Mar-27" },
  { value: "apr-27", label: "Apr-27" },
  { value: "may-27", label: "May-27" },
  { value: "jun-27", label: "Jun-27" },
  { value: "jul-27", label: "Jul-27" },
  { value: "aug-27", label: "Aug-27" },
  { value: "sep-27", label: "Sep-27" },
  { value: "oct-27", label: "Oct-27" },
  { value: "nov-27", label: "Nov-27" },
  { value: "dec-27", label: "Dec-27" },
];

export const annualHorizonOptions = [
  { value: "2025", label: "2025" },
  { value: "2026", label: "2026" },
  { value: "2027", label: "2027" },
  { value: "2028", label: "2028" },
  { value: "2029", label: "2029" },
  { value: "2030", label: "2030" },
];

export function useFilters(
  variant: "summary" | "assumptions" | "waterfall" = "summary"
) {
  const [filters, setFilters] = useState<FilterState>(() => {
    const defaultScenarios = scenarioOptions.map((o) => o.value); // ✅ ["budget2026","lbe2026"]

    return {
      brand: "brand-a",
      indication: "indication-a",
      metric: variant === "waterfall" ? "total-demand" : "net-revenue",
      metrics: metricOptions.map((o) => o.value),
      line: variant === "assumptions" ? "1l" : "all",

      scenario: "budget-lbe",
      scenarios: variant === "waterfall" ? [] : defaultScenarios, // ✅ checked by default for summary/assumptions

      scenarioFrom: "budget2026",
      scenarioTo: "lbe2026",

      granularity: "monthly",
      horizonStart: "jan-25",
      horizonEnd: variant === "waterfall" ? "dec-25" : "aug-26",
    };
  });

  const horizonOptions = useMemo(() => {
    return filters.granularity === "annually"
      ? annualHorizonOptions
      : monthlyHorizonOptions;
  }, [filters.granularity]);

  const updateFilter = useCallback(
    (key: keyof FilterState, value: string | string[]) => {
      setFilters((prev) => {
        const newFilters = { ...prev, [key]: value };

        if (key === "granularity" && typeof value === "string") {
          if (value === "annually") {
            newFilters.horizonStart = "2025";
            newFilters.horizonEnd = "2026";
          } else {
            newFilters.horizonStart = "jan-25";
            newFilters.horizonEnd = variant === "waterfall" ? "dec-25" : "aug-26";
          }
        }

        return newFilters;
      });
    },
    [variant]
  );

  const getDisplayHorizon = useCallback(() => {
    if (filters.granularity === "annually") {
      return `${filters.horizonStart} - ${filters.horizonEnd}`;
    }
    const startOption = monthlyHorizonOptions.find(
      (o) => o.value === filters.horizonStart
    );
    const endOption = monthlyHorizonOptions.find(
      (o) => o.value === filters.horizonEnd
    );
    return `${startOption?.label || filters.horizonStart} - ${
      endOption?.label || filters.horizonEnd
    }`;
  }, [filters]);

  const getBrandLabel = useCallback(() => {
    switch (filters.brand) {
      case "brand-a":
        return "Brand A";
      case "brand-b":
        return "Brand B";
      case "brand-c":
        return "Brand C";
      default:
        return "Brand A";
    }
  }, [filters.brand]);

  const getMetricLabel = useCallback(() => {
    const option = metricOptions.find((o) => o.value === filters.metric);
    if (option) return option.label;
    if (filters.metric === "total-demand") return "Total Demand";
    return "Net Revenue";
  }, [filters.metric]);

  return {
    filters,
    updateFilter,
    horizonOptions,
    getDisplayHorizon,
    getBrandLabel,
    getMetricLabel,
  };
}
