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
  /** ECO-114: extra ecological flow kept in the river (round card). */
  ecologicalExtraM3s?: number;
  /** ECO-114: battery efficiencies after research (lithium). */
  batteryEfficiency?: Readonly<{ charge: number; discharge: number }>;
  /** ECO-116: energy sold from the battery this round. */
  batterySaleKWh?: number;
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
        hydro: { ...round.hydro, efficiency: city.hydroEfficiency, ecologicalMinimumM3s: round.hydro.ecologicalMinimumM3s + (city.ecologicalExtraM3s ?? 0) },
        hydroUptimeFraction: city.hydroUptimeFraction,
        batteryCapacityBonusKWh: city.batteryCapacityBonusKWh,
        ...(city.batteryEfficiency === undefined ? {} : { batteryEfficiency: city.batteryEfficiency }),
        ...((city.batterySaleKWh ?? 0) > 0 ? { batteryWithdrawKWh: city.batterySaleKWh } : {}),
      };
    }),
  };
}
