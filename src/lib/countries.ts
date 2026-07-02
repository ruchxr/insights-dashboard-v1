// Shared country breakdown utilities used across dashboard tabs (Summary, Assumptions)
// so the same 5-market split stays consistent everywhere it's shown.

export const countries = ["China", "France", "Germany", "Japan", "US"] as const;
export type Country = (typeof countries)[number];

export const countryColors: Record<Country, string> = {
  China: "#F97316",
  France: "#0EA5E9",
  Germany: "#7C3AED",
  Japan: "#1E3A8A",
  US: "#FACC15",
};

// Base demo split of an aggregate value across countries (sums to 1).
// Jittered per seed key below so the mix isn't the exact same ratio every time.
export const countryWeights: Record<Country, number> = {
  China: 0.1,
  France: 0.08,
  Germany: 0.15,
  Japan: 0.12,
  US: 0.55,
};

// Deterministic hash -> [0, 1) so the "random" variation is stable across re-renders
// but still differs per country/metric/seed.
const hashSeed = (str: string) => {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return hash;
};

const seededRandom = (seed: number) => {
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
};

// Splits an aggregate value across countries, jittering each country's weight
// (+/-25%) per seedKey/metric, then rescaling so the split still sums to the total.
export const getCountryBreakdown = (
  aggregateValue: number,
  seedKey: string,
  metric: string
): Record<Country, number> => {
  const jitteredWeights = countries.map(
    (c) => countryWeights[c] * (0.75 + seededRandom(hashSeed(`${c}|${metric}|${seedKey}`)) * 0.5)
  );
  const weightSum = jitteredWeights.reduce((sum, w) => sum + w, 0);

  const result = {} as Record<Country, number>;
  countries.forEach((c, i) => {
    const raw = (aggregateValue * jitteredWeights[i]) / weightSum;
    result[c] = metric === "dose-month" ? Math.round(raw * 100) / 100 : Math.round(raw);
  });
  return result;
};
