/** Candidate run-of-river model; inputs and outputs are provisional, not validated (docs/02 C, K). */
export type HydroInput = Readonly<{
  riverM3s: number; ecologicalMinimumM3s: number; requestedM3s: number; turbineMaximumM3s: number;
  grossHeadM: number; lossS2PerM5: number; efficiency: number; densityKgM3: number; gravityMs2: number;
}>;

export type HydroResult =
  | Readonly<{ ok: true; turbineM3s: number; bypassM3s: number; netHeadM: number; powerW: number; powerKW: number; naturalShortage: boolean }>
  | Readonly<{ ok: false; reason: "INVALID_INPUT" | "OVERFLOW" }>;

export function calculateHydro(input: HydroInput): HydroResult {
  const { riverM3s, ecologicalMinimumM3s, requestedM3s, turbineMaximumM3s, grossHeadM, lossS2PerM5, efficiency, densityKgM3, gravityMs2 } = input;
  if (![riverM3s, ecologicalMinimumM3s, requestedM3s, turbineMaximumM3s, grossHeadM, lossS2PerM5, efficiency, densityKgM3, gravityMs2].every(Number.isFinite)
    || Math.min(riverM3s, ecologicalMinimumM3s, requestedM3s, turbineMaximumM3s, grossHeadM, lossS2PerM5, efficiency) < 0
    || efficiency > 1 || densityKgM3 <= 0 || gravityMs2 <= 0) return { ok: false, reason: "INVALID_INPUT" };
  const turbineM3s = Math.min(requestedM3s, turbineMaximumM3s, Math.max(0, riverM3s - ecologicalMinimumM3s));
  const lossM = lossS2PerM5 * turbineM3s * turbineM3s;
  const netHeadM = Math.max(0, grossHeadM - lossM);
  const powerW = efficiency * densityKgM3 * gravityMs2 * turbineM3s * netHeadM;
  if (![lossM, netHeadM, powerW].every(Number.isFinite)) return { ok: false, reason: "OVERFLOW" };
  return { ok: true, turbineM3s, bypassM3s: riverM3s - turbineM3s, netHeadM, powerW, powerKW: powerW / 1000, naturalShortage: riverM3s < ecologicalMinimumM3s };
}
