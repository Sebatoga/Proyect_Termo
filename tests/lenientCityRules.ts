import type { CityRules } from "../src/application/city/cityRules";

export const lenient = (original: Readonly<{ defaultCityRules: CityRules }>) => ({
  ...original,
  defaultCityRules: { ...original.defaultCityRules, failureStreakToLose: 99, objective: { criticalCoverage: 0, totalCoverage: 0 } },
});
