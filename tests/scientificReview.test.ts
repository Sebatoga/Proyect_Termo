import { describe, expect, it } from "vitest";
import { rollUnit } from "../src/application/city/cityRisk";
import { createPhysicalRoundSession } from "../src/application/round-session/createPhysicalRoundSession";
import { getPhysicalScenario } from "../src/console/physicalScenario";
import { dispatchBattery } from "../src/simulation/batteryDispatch";
import type { BatteryDispatchInput } from "../src/simulation/batteryDispatch";
import { calculateHydro } from "../src/simulation/hydro";
import { calculatePv } from "../src/simulation/pv";

// Independent checks for the AI-assisted scientific review (ECO-002, 2026-12-09).
// They recompute physics by hand instead of reusing the models' own formulas.

const uniform = (seed: number, index: number, low: number, high: number): number => low + (high - low) * rollUnit(seed, index, 0);
const MODES = ["idle", "auto", "reserve", "discharge", "charge"] as const;

describe("bus and battery conserve energy (1st law, docs/02 E)", () => {
  it("balances every random dispatch: sources + discharge = served + charge + curtailment, and the battery change matches its losses", () => {
    for (let seed = 1; seed <= 4000; seed += 1) {
      const capacityKWh = uniform(seed, 0, 0.2, 3);
      const input: BatteryDispatchInput = {
        generationKW: uniform(seed, 1, 0, 120), criticalDemandKW: uniform(seed, 2, 0, 80), nonCriticalDemandKW: uniform(seed, 3, 0, 60),
        dtS: uniform(seed, 4, 1, 120), mode: MODES[seed % MODES.length] ?? "auto",
        battery: {
          capacityKWh, energyKWh: uniform(seed, 5, 0, 1) * capacityKWh, maxChargeKW: uniform(seed, 6, 0, 60), maxDischargeKW: uniform(seed, 7, 0, 60),
          chargeEfficiency: uniform(seed, 8, 0.6, 1), dischargeEfficiency: uniform(seed, 9, 0.6, 1),
        },
      };
      const result = dispatchBattery(input);
      if (!result.ok) throw new Error(`seed ${seed}: ${result.reason}`);
      const dtH = input.dtS / 3600;
      const served = result.criticalServedKW + result.nonCriticalServedKW;
      // Bus balance in kW.
      expect(input.generationKW + result.dischargeKW).toBeCloseTo(served + result.chargeKW + result.curtailmentKW, 9);
      // Storage balance in kWh: what enters minus what leaves equals the stored change plus losses.
      const stored = result.energyKWh - input.battery.energyKWh;
      expect((result.chargeKW - result.dischargeKW) * dtH).toBeCloseTo(stored + result.batteryLossKWh, 9);
      // Physical bounds.
      expect(result.energyKWh).toBeGreaterThanOrEqual(0);
      expect(result.energyKWh).toBeLessThanOrEqual(capacityKWh + 1e-12);
      expect(result.batteryLossKWh).toBeGreaterThanOrEqual(-1e-12);
      expect(result.chargeKW > 0 && result.dischargeKW > 0).toBe(false);
      expect(result.criticalServedKW).toBeLessThanOrEqual(input.criticalDemandKW + 1e-9);
      expect(result.curtailmentKW).toBeGreaterThanOrEqual(-1e-9);
      // Critical load is served first.
      if (result.nonCriticalServedKW > 1e-9) expect(result.criticalUnservedKW).toBeCloseTo(0, 9);
    }
  });
});

describe("hydro respects continuity and the ecological flow (docs/02 C, G)", () => {
  it("never takes more water than the river leaves above the ecological minimum, and reproduces P = ηρgQH by hand", () => {
    for (const riverM3s of [0, 0.5, 1, 1.5, 2.5, 4, 8]) {
      for (const requestedM3s of [0, 0.4, 1, 1.5, 2.25, 3, 5]) {
        const input = { riverM3s, ecologicalMinimumM3s: 1, requestedM3s, turbineMaximumM3s: 3, grossHeadM: 3, lossS2PerM5: 0.1, efficiency: 0.8, densityKgM3: 1000, gravityMs2: 9.81 };
        const result = calculateHydro(input);
        if (!result.ok) throw new Error(result.reason);
        expect(result.turbineM3s + result.bypassM3s).toBeCloseTo(riverM3s, 12);
        expect(result.bypassM3s).toBeGreaterThanOrEqual(Math.min(riverM3s, 1) - 1e-12);
        expect(result.turbineM3s).toBeLessThanOrEqual(Math.min(requestedM3s, 3) + 1e-12);
        const headM = 3 - 0.1 * result.turbineM3s ** 2;
        expect(result.powerW).toBeCloseTo(0.8 * 1000 * 9.81 * result.turbineM3s * headM, 6);
      }
    }
  });

  it("gives the game's order of magnitude: about 33 kW at 1.5 m³/s and 49 kW at 3 m³/s with 3 m of gross head", () => {
    const at = (requestedM3s: number): number => {
      const result = calculateHydro({ riverM3s: 4, ecologicalMinimumM3s: 1, requestedM3s, turbineMaximumM3s: 3, grossHeadM: 3, lossS2PerM5: 0.1, efficiency: 0.8, densityKgM3: 1000, gravityMs2: 9.81 });
      if (!result.ok) throw new Error(result.reason);
      return result.powerKW;
    };
    expect(at(1.5)).toBeCloseTo(32.67, 2);
    expect(at(3)).toBeCloseTo(49.44, 2);
  });
});

describe("panel heat balance: explicit Euler against the exact solution (docs/02 B)", () => {
  // With constant G and T_air the lumped model is linear in T:  C dT/dt = a - b T
  // a = αAG + hA·T_air - AGη(1 + 25β),  b = hA - AGηβ   (while the electrical output stays positive).
  const panel = { areaM2: 100, irradianceWm2: 1000, efficiencyRef: 0.2, betaPerK: 0.004, absorptivity: 0.9, convectionWm2K: 10, capacityJK: 1_000_000 };
  const exact = (cellC: number, airC: number, seconds: number): number => {
    const { areaM2: A, irradianceWm2: G, efficiencyRef: eta, betaPerK: beta, absorptivity: alpha, convectionWm2K: h, capacityJK: C } = panel;
    const a = alpha * A * G + h * A * airC - A * G * eta * (1 + 25 * beta);
    const b = h * A - A * G * eta * beta;
    const steady = a / b;
    return steady + (cellC - steady) * Math.exp(-b * seconds / C);
  };

  it("stays within 1 K of the exact cell temperature over the six 60 s rounds (measured 0,52 K: <0,3 % of PV power)", () => {
    let euler = 25;
    for (let round = 0; round < 6; round += 1) {
      const result = calculatePv({ ...panel, cellC: euler, airC: 25, dtS: 60 });
      if (!result.ok) throw new Error(result.reason);
      euler = result.nextCellC;
    }
    const error = Math.abs(euler - exact(25, 25, 360));
    expect(error).toBeLessThan(1);
    expect(0.004 * error).toBeLessThan(0.003);
  });

  it("documents the steady state the parameters imply: about 101 °C with 25 °C air, far above a nominal operating cell temperature", () => {
    // Long-run limit of the exact solution; real modules at ~800 W/m² sit near 45 °C (NOCT), so h = 10 W/(m²·K) overestimates heating.
    expect(exact(25, 25, 1e9)).toBeGreaterThan(100);
    expect(exact(25, 25, 1e9)).toBeLessThan(106);
  });

  it("keeps the PV electrical output below the absorbed radiation and lower when the cell is hotter", () => {
    const cool = calculatePv({ ...panel, cellC: 25, airC: 25, dtS: 60 });
    const hot = calculatePv({ ...panel, cellC: 45, airC: 40, dtS: 60 });
    if (!cool.ok || !hot.ok) throw new Error("pv");
    expect(cool.powerW).toBeLessThan(cool.absorbedW);
    expect(hot.powerKW).toBeCloseTo(20 * (1 - 0.004 * 20), 9);
  });
});

describe("a whole six-round game closes its energy books", () => {
  it.each(["normal", "difficult"] as const)("audits every kWh in %s", (difficulty) => {
    const scenario = getPhysicalScenario(difficulty);
    const created = createPhysicalRoundSession(scenario);
    if (!created.ok) throw new Error(created.reason);
    const decisions = [["auto", 1.5], ["discharge", 2], ["auto", 0.4], ["reserve", 3], ["discharge", 1], ["auto", 0.5]] as const;
    for (const [batteryMode, requestedM3s] of decisions) expect(created.session.confirm({ requestedM3s, batteryMode }).ok).toBe(true);
    const { history, batteryEnergyKWh } = created.session.snapshot();
    let inKWh = 0;
    let outKWh = 0;
    let netStorageKWh = 0;
    let lossKWh = 0;
    for (const { generation, dispatch, startSimulatedS, endSimulatedS } of history) {
      const dtH = (endSimulatedS - startSimulatedS) / 3600;
      inKWh += (generation.hydro.powerKW + generation.pv.powerKW + dispatch.dischargeKW) * dtH;
      outKWh += (dispatch.criticalServedKW + dispatch.nonCriticalServedKW + dispatch.chargeKW + dispatch.curtailmentKW) * dtH;
      netStorageKWh += (dispatch.chargeKW - dispatch.dischargeKW) * dtH;
      lossKWh += dispatch.batteryLossKWh;
    }
    expect(inKWh).toBeCloseTo(outKWh, 9);
    expect(batteryEnergyKWh - scenario.battery.energyKWh).toBeCloseTo(netStorageKWh - lossKWh, 9);
  });
});
