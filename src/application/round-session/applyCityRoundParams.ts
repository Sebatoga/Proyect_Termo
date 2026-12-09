import type { PhysicalSessionOptions } from "./createPhysicalRoundSession";

export type CityRoundParams = Readonly<{
  criticalDemandKW: number;
  nonCriticalDemandKW: number;
  pvAreaM2: number;
  /** Panel heat capacity; scales with the area (same thermal mass per m²), which also keeps the explicit thermal step stable. */
  pvCapacityJK: number;
  hydroEfficiency: number;
  hydroUptimeFraction: number;
  batteryCapacityBonusKWh: number;
}>;

export function applyCityRoundParams(
  options: PhysicalSessionOptions,
  params: readonly (CityRoundParams | null | undefined)[],
): PhysicalSessionOptions {
  return {
    ...options,
    rounds: options.rounds.map((round, index) => {
      const city = params[index];
      if (city === null || city === undefined) return round;
      return {
        ...round,
        criticalDemandKW: city.criticalDemandKW,
        nonCriticalDemandKW: city.nonCriticalDemandKW,
        pv: { ...round.pv, areaM2: city.pvAreaM2, capacityJK: city.pvCapacityJK },
        hydro: { ...round.hydro, efficiency: city.hydroEfficiency },
        hydroUptimeFraction: city.hydroUptimeFraction,
        batteryCapacityBonusKWh: city.batteryCapacityBonusKWh,
      };
    }),
  };
}
