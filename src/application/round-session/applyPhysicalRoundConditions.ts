import type { PhysicalRoundScenario, PhysicalSessionOptions } from "./createPhysicalRoundSession";

/** Scenario values replaced by a device input under the provisional gameplay policy. */
export type PhysicalRoundConditions = Readonly<{
  airC: number;
  irradianceWm2: number;
  nonCriticalServiceFraction: number;
}>;

export function applyPhysicalRoundConditions(
  options: PhysicalSessionOptions,
  overrides: readonly (PhysicalRoundConditions | null)[],
): PhysicalSessionOptions {
  return {
    ...options,
    rounds: options.rounds.map((round, index): PhysicalRoundScenario => {
      const override = overrides[index];
      if (override === null || override === undefined) return round;
      return {
        ...round,
        pv: { ...round.pv, airC: override.airC, irradianceWm2: override.irradianceWm2 },
        nonCriticalServiceFraction: override.nonCriticalServiceFraction,
      };
    }),
  };
}
