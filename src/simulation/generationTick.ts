import { calculateHydro } from "./hydro";
import type { HydroInput, HydroResult } from "./hydro";
import { calculatePv } from "./pv";
import type { PvInput, PvResult } from "./pv";

export type GenerationTickInput = Readonly<{ hydro: HydroInput; pv: PvInput }>;
export type GenerationTickResult =
  | Readonly<{ ok: true; hydro: Extract<HydroResult, { ok: true }>; pv: Extract<PvResult, { ok: true }>; generationKWh: number }>
  | Readonly<{ ok: false; source: "hydro" | "pv" | "tick"; reason: string }>;

/** One provisional simulated interval; no battery, bus, sensor or product integration. */
export function generationTick(input: GenerationTickInput): GenerationTickResult {
  const hydro = calculateHydro(input.hydro);
  if (!hydro.ok) return { ok: false, source: "hydro", reason: hydro.reason };
  const pv = calculatePv(input.pv);
  if (!pv.ok) return { ok: false, source: "pv", reason: pv.reason };
  const generationKWh = (hydro.powerKW + pv.powerKW) * (input.pv.dtS / 3600);
  if (!Number.isFinite(generationKWh)) return { ok: false, source: "tick", reason: "OVERFLOW" };
  return { ok: true, hydro, pv, generationKWh };
}
