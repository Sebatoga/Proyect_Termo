import { describe, expect, it } from "vitest";
import { calculateHydro } from "../src/simulation/hydro";
import { calculatePv } from "../src/simulation/pv";
import { generationTick } from "../src/simulation/generationTick";

const hydro = { riverM3s: 4, ecologicalMinimumM3s: 1, requestedM3s: 2, turbineMaximumM3s: 3, grossHeadM: 20, lossS2PerM5: 0.1, efficiency: 0.8, densityKgM3: 1000, gravityMs2: 9.81 };
const pv = { areaM2: 100, irradianceWm2: 1000, efficiencyRef: 0.2, betaPerK: 0.004, absorptivity: 0.9, convectionWm2K: 10, capacityJK: 1000000, cellC: 25, airC: 25, dtS: 60 };

describe("provisional hydro", () => {
  it("matches the documented SI vector and preserves flow", () => {
    const result = calculateHydro(hydro);
    if (!result.ok) throw new Error(result.reason);
    expect(result.netHeadM).toBeCloseTo(19.6, 10);
    expect(result.powerKW).toBeCloseTo(307.6416, 9);
    expect(result.bypassM3s).toBe(2);
    expect(result.bypassM3s + result.turbineM3s).toBe(hydro.riverM3s);
  });
  it.each([0, 0.5])("does not divert water in natural shortage %s", (riverM3s) => {
    const result = calculateHydro({ ...hydro, riverM3s });
    if (!result.ok) throw new Error(result.reason);
    expect(result.turbineM3s).toBe(0);
    expect(result.bypassM3s).toBe(riverM3s);
    expect(result.naturalShortage).toBe(true);
  });
  it("limits diversion and zeroes power when head losses exceed gross head", () => {
    const result = calculateHydro({ ...hydro, requestedM3s: 10, lossS2PerM5: 10 });
    if (!result.ok) throw new Error(result.reason);
    expect(result.turbineM3s).toBe(3);
    expect(result.bypassM3s).toBe(1);
    expect(result.powerW).toBe(0);
  });
  it.each([-1, NaN, Infinity])("rejects invalid flow %s", (riverM3s) => {
    expect(calculateHydro({ ...hydro, riverM3s })).toEqual({ ok: false, reason: "INVALID_INPUT" });
  });
});

describe("provisional PV", () => {
  it.each([[25, 20], [35, 19.2]])("matches electrical vector at %s C", (cellC, powerKW) => {
    const result = calculatePv({ ...pv, cellC, dtS: 0 });
    if (!result.ok) throw new Error(result.reason);
    expect(result.powerKW).toBeCloseTo(powerKW, 9);
  });
  it("cools at night and produces no electricity", () => {
    const result = calculatePv({ ...pv, irradianceWm2: 0, cellC: 35 });
    if (!result.ok) throw new Error(result.reason);
    expect(result.powerW).toBe(0);
    expect(result.nextCellC).toBeCloseTo(34.4, 10);
  });
  it("preserves the thermal balance over one Euler step", () => {
    const result = calculatePv(pv);
    if (!result.ok) throw new Error(result.reason);
    expect((result.nextCellC - pv.cellC) * pv.capacityJK).toBeCloseTo((90000 - 20000) * 60, 6);
  });
  it("rejects unstable steps and electrical output exceeding absorption", () => {
    expect(calculatePv({ ...pv, dtS: 101 })).toEqual({ ok: false, reason: "UNSTABLE_STEP" });
    expect(calculatePv({ ...pv, absorptivity: 0.1 })).toEqual({ ok: false, reason: "ENERGY_INCONSISTENT" });
  });
  it.each([[25, 100], [40, 100], [25, 1100]])("rejects electrical feedback at %s C with a %s s step", (cellC, dtS) => {
    expect(calculatePv({ ...pv, cellC, convectionWm2K: 0, betaPerK: 0.1, dtS }))
      .toEqual({ ok: false, reason: "UNSTABLE_STEP" });
  });
  it("accepts a step at the conservative feedback limit", () => {
    const result = calculatePv({ ...pv, convectionWm2K: 0, betaPerK: 0.1, dtS: 50 });
    if (!result.ok) throw new Error(result.reason);
    expect(result.nextCellC).toBeCloseTo(28.5, 10);
  });
  it.each([-1, NaN, Infinity])("rejects invalid irradiance %s", (irradianceWm2) => {
    expect(calculatePv({ ...pv, irradianceWm2 })).toEqual({ ok: false, reason: "INVALID_INPUT" });
  });
});

describe("provisional generation tick", () => {
  it("converts combined kW to kWh over simulated seconds", () => {
    const result = generationTick({ hydro, pv });
    if (!result.ok) throw new Error(result.reason);
    expect(result.generationKWh).toBeCloseTo((307.6416 + 20) / 60, 10);
  });
  it("rejects invalid PV instead of resolving a partial tick", () => {
    expect(generationTick({ hydro, pv: { ...pv, irradianceWm2: -1 } })).toEqual({ ok: false, source: "pv", reason: "INVALID_INPUT" });
  });
});
