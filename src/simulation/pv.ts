/** Candidate lumped PV model, provisional and not scientifically validated (docs/02 B, K). */
export type PvInput = Readonly<{
  areaM2: number; irradianceWm2: number; efficiencyRef: number; betaPerK: number;
  absorptivity: number; convectionWm2K: number; capacityJK: number;
  cellC: number; airC: number; dtS: number;
}>;

export type PvResult =
  | Readonly<{ ok: true; powerW: number; powerKW: number; absorbedW: number; convectionW: number; nextCellC: number }>
  | Readonly<{ ok: false; reason: "INVALID_INPUT" | "UNSTABLE_STEP" | "ENERGY_INCONSISTENT" | "OVERFLOW" }>;

export function calculatePv(input: PvInput): PvResult {
  const { areaM2, irradianceWm2, efficiencyRef, betaPerK, absorptivity, convectionWm2K, capacityJK, cellC, airC, dtS } = input;
  if (![areaM2, irradianceWm2, efficiencyRef, betaPerK, absorptivity, convectionWm2K, capacityJK, cellC, airC, dtS].every(Number.isFinite)
    || areaM2 <= 0 || irradianceWm2 < 0 || efficiencyRef < 0 || efficiencyRef > 1 || betaPerK < 0
    || absorptivity < 0 || absorptivity > 1 || convectionWm2K < 0 || capacityJK <= 0
    || cellC < -273.15 || airC < -273.15 || dtS < 0) return { ok: false, reason: "INVALID_INPUT" };
  // Bound both slopes of the piecewise thermal balance, including a crossing of
  // the zero-power threshold: -h*A/C and A*(G*eta*beta-h)/C.
  // The 0.1 Euler resolution limit is provisional, not scientific validation;
  // positive feedback can still cause physical growth even with a small step.
  const electricalSlopeWm2K = irradianceWm2 * efficiencyRef * betaPerK;
  const stability = dtS * areaM2 / capacityJK
    * Math.max(convectionWm2K, Math.abs(electricalSlopeWm2K - convectionWm2K));
  const absorbedW = absorptivity * areaM2 * irradianceWm2;
  const powerW = areaM2 * irradianceWm2 * efficiencyRef * Math.max(0, 1 - betaPerK * (cellC - 25));
  const convectionW = convectionWm2K * areaM2 * (cellC - airC);
  const nextCellC = cellC + dtS * (absorbedW - convectionW - powerW) / capacityJK;
  if (![stability, absorbedW, powerW, convectionW, nextCellC].every(Number.isFinite)) return { ok: false, reason: "OVERFLOW" };
  if (stability > 0.1) return { ok: false, reason: "UNSTABLE_STEP" };
  if (powerW > absorbedW || nextCellC < -273.15) return { ok: false, reason: "ENERGY_INCONSISTENT" };
  return { ok: true, powerW, powerKW: powerW / 1000, absorbedW, convectionW, nextCellC };
}
