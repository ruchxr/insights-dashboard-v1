import { useEffect } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  FilterState,
  metricOptions,
  scenarioOptions,
  indicationOptions,
} from "@/hooks/useFilters";
import { ChevronDown } from "lucide-react";

interface FilterBarProps {
  variant?: "summary" | "assumptions" | "waterfall";
  filters: FilterState;
  onFilterChange: (key: keyof FilterState, value: string | string[]) => void;
  horizonOptions: { value: string; label: string }[];
  onExport?: () => void;
}

export function FilterBar({
  variant = "summary",
  filters,
  onFilterChange,
  horizonOptions,
  onExport,
}: FilterBarProps) {
  // ✅ Default scenarios (Budget + LBE)
  const defaultScenarios = ["budget2026", "lbe2026"] as const;

  useEffect(() => {
    if (
      variant !== "waterfall" &&
      (!filters.scenarios || filters.scenarios.length === 0)
    ) {
      onFilterChange("scenarios", [...defaultScenarios]);
    }
  }, [variant, filters.scenarios?.length, onFilterChange]);

  const normalizedScenarios =
    filters.scenarios && filters.scenarios.length > 0
      ? filters.scenarios
      : [...defaultScenarios];

  // ✅ Enable export for both Summary and Assumptions (and optionally Waterfall if you want)
  const isExportEnabled = typeof onExport === "function";

  return (
    <div className="flex items-center gap-4 px-6 py-4 bg-card border-b border-border flex-wrap">
      <div className="flex flex-col gap-1">
        <label className="text-xs font-medium text-foreground border-b border-foreground inline-block w-fit">
          Brand
        </label>
        <Select
          value={filters.brand}
          onValueChange={(v) => onFilterChange("brand", v)}
        >
          <SelectTrigger className="w-28 h-8 text-sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="brand-a">Brand A</SelectItem>
            <SelectItem value="brand-b">Brand B</SelectItem>
            <SelectItem value="brand-c">Brand C</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-xs font-medium text-foreground border-b border-foreground inline-block w-fit">
          Indication
        </label>
        <Select
          value={filters.indication}
          onValueChange={(v) => onFilterChange("indication", v)}
        >
          <SelectTrigger className="w-32 h-8 text-sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {indicationOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {variant !== "waterfall" && (
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-foreground border-b border-foreground inline-block w-fit">
            Metric
          </label>

          {variant === "assumptions" ? (
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className="w-40 h-8 text-sm justify-between font-normal"
                >
                  <span className="truncate">
                    {filters.metrics.length === 0
                      ? "Select metrics"
                      : filters.metrics.length === metricOptions.length
                      ? "All Metrics"
                      : filters.metrics.length === 1
                      ? metricOptions.find((o) => o.value === filters.metrics[0])
                          ?.label
                      : `${filters.metrics.length} selected`}
                  </span>
                  <ChevronDown className="h-4 w-4 opacity-50" />
                </Button>
              </PopoverTrigger>

              <PopoverContent className="w-48 p-2 bg-popover z-50" align="start">
                <div className="space-y-2">
                  {metricOptions.map((option) => (
                    <div
                      key={option.value}
                      className="flex items-center space-x-2"
                    >
                      <Checkbox
                        id={`metric-${option.value}`}
                        checked={filters.metrics.includes(option.value)}
                        onCheckedChange={(checked) => {
                          const newMetrics = checked
                            ? [...filters.metrics, option.value]
                            : filters.metrics.filter((m) => m !== option.value);
                          onFilterChange("metrics", newMetrics);
                        }}
                      />
                      <label
                        htmlFor={`metric-${option.value}`}
                        className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                      >
                        {option.label}
                      </label>
                    </div>
                  ))}
                </div>
              </PopoverContent>
            </Popover>
          ) : (
            <Select
              value={filters.metric}
              onValueChange={(v) => onFilterChange("metric", v)}
            >
              <SelectTrigger className="w-36 h-8 text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {metricOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
      )}

      {variant !== "waterfall" && (
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-foreground border-b border-foreground inline-block w-fit">
            Line
          </label>
          <Select
            value={filters.line}
            onValueChange={(v) => onFilterChange("line", v)}
          >
            <SelectTrigger className="w-20 h-8 text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="1l">1L</SelectItem>
              <SelectItem value="2l">2L</SelectItem>
              <SelectItem value="3l">3L</SelectItem>
              <SelectItem value="4l">4L+</SelectItem>
            </SelectContent>
          </Select>
        </div>
      )}

      <div className="flex flex-col gap-1">
        <label className="text-xs font-medium text-foreground border-b border-foreground inline-block w-fit">
          Scenario
        </label>

        {variant === "waterfall" ? (
          <div className="flex items-center gap-2">
            <Select
              value={filters.scenarioFrom}
              onValueChange={(v) => onFilterChange("scenarioFrom", v)}
            >
              <SelectTrigger className="w-24 h-8 text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="budget2026">Budget 2026</SelectItem>
              </SelectContent>
            </Select>

            <span className="text-sm text-muted-foreground">vs</span>

            <Select
              value={filters.scenarioTo}
              onValueChange={(v) => onFilterChange("scenarioTo", v)}
            >
              <SelectTrigger className="w-24 h-8 text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="lbe2026">LBE 2026</SelectItem>
              </SelectContent>
            </Select>
          </div>
        ) : variant === "summary" ? (
          <Select
            value={
              normalizedScenarios.length === 2
                ? "both"
                : normalizedScenarios[0] ?? "both"
            }
            onValueChange={(v) =>
              onFilterChange(
                "scenarios",
                v === "both" ? scenarioOptions.map((o) => o.value) : [v]
              )
            }
          >
            <SelectTrigger className="w-36 h-8 text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="both">Budget &amp; LBE</SelectItem>
              {scenarioOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : (
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className="w-40 h-8 text-sm justify-between font-normal"
              >
                <span className="truncate">
                  {normalizedScenarios.length === 0
                    ? "Select scenarios"
                    : normalizedScenarios.length === scenarioOptions.length
                    ? "All Scenarios"
                    : scenarioOptions
                        .filter((o) => normalizedScenarios.includes(o.value))
                        .map((o) => o.label)
                        .join(", ")}
                </span>
                <ChevronDown className="h-4 w-4 opacity-50" />
              </Button>
            </PopoverTrigger>

            <PopoverContent className="w-40 p-2 bg-popover z-50" align="start">
              <div className="space-y-2">
                {scenarioOptions.map((option) => (
                  <div
                    key={option.value}
                    className="flex items-center space-x-2"
                  >
                    <Checkbox
                      id={option.value}
                      checked={normalizedScenarios.includes(option.value)}
                      onCheckedChange={(checked) => {
                        const current = normalizedScenarios;
                        const newScenarios = checked
                          ? Array.from(new Set([...current, option.value]))
                          : current.filter((s) => s !== option.value);

                        onFilterChange("scenarios", newScenarios);
                      }}
                    />
                    <label
                      htmlFor={option.value}
                      className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                    >
                      {option.label}
                    </label>
                  </div>
                ))}
              </div>
            </PopoverContent>
          </Popover>
        )}
      </div>

      {variant !== "waterfall" && (
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-foreground border-b border-foreground inline-block w-fit">
            Granularity
          </label>
          <Select
            value={filters.granularity}
            onValueChange={(v) => onFilterChange("granularity", v)}
          >
            <SelectTrigger className="w-28 h-8 text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="monthly">Monthly</SelectItem>
              <SelectItem value="annually">Annually</SelectItem>
            </SelectContent>
          </Select>
        </div>
      )}

      <div className="flex flex-col gap-1">
        <label className="text-xs font-medium text-foreground border-b border-foreground inline-block w-fit">
          Horizon
        </label>
        <div className="flex items-center gap-2">
          <Select
            value={filters.horizonStart}
            onValueChange={(v) => onFilterChange("horizonStart", v)}
          >
            <SelectTrigger className="w-24 h-8 text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {horizonOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <span className="text-sm text-muted-foreground">to</span>

          <Select
            value={filters.horizonEnd}
            onValueChange={(v) => onFilterChange("horizonEnd", v)}
          >
            <SelectTrigger className="w-24 h-8 text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {horizonOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <Button
        variant="outline"
        className="ml-auto h-8 px-4 bg-blue-900 text-white font-medium hover:bg-white hover:text-blue-900"
        onClick={onExport}
        disabled={!isExportEnabled}
      >
        Export Data
      </Button>
    </div>
  );
}
