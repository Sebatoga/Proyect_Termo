import { describe, expect, it } from "vitest";
import { dispatchBattery } from "../src/simulation/batteryDispatch";
import type { BatteryDispatchInput } from "../src/simulation/batteryDispatch";

const base: BatteryDispatchInput = {
  generationKW: 0, criticalDemandKW: 0, nonCriticalDemandKW: 0, dtS: 60, mode: "auto",
  battery: { energyKWh: 5, capacityKWh: 10, maxChargeKW: 120, maxDischargeKW: 120, chargeEfficiency: 0.95, dischargeEfficiency: 0.9 },
};

describe("provisional battery and bus", () => {
  it.each([
    { generationKW: 120, criticalDemandKW: 40, expectedCriticalServedKW: 40, expectedCurtailmentKW: 80 },
    { generationKW: 0, criticalDemandKW: 40, expectedCriticalServedKW: 0, expectedCurtailmentKW: 0 },
  ])("keeps storage idle while dispatching the bus with $generationKW kW generation", (scenario) => {
    const result = dispatchBattery({ ...base, ...scenario, mode: "idle" });
    if (!result.ok) throw new Error(result.reason);
    expect(result.energyKWh).toBe(base.battery.energyKWh);
    expect(result.chargeKW).toBe(0);
    expect(result.dischargeKW).toBe(0);
    expect(result.criticalServedKW).toBe(scenario.expectedCriticalServedKW);
    expect(result.curtailmentKW).toBe(scenario.expectedCurtailmentKW);
  });

  it("charges with the documented energy and loss vector", () => {
    const result = dispatchBattery({ ...base, generationKW: 120 });
    if (!result.ok) throw new Error(result.reason);
    expect(result.chargeKW).toBeCloseTo(120, 10);
    expect(result.energyKWh).toBeCloseTo(6.9, 10);
    expect(result.batteryLossKWh).toBeCloseTo(0.1, 10);
    expect(result.dischargeKW).toBe(0);
  });

  it("maps the host charge mode to charge-only dispatch", () => {
    const result = dispatchBattery({ ...base, generationKW: 120, mode: "charge" });
    if (!result.ok) throw new Error(result.reason);
    expect(result.chargeKW).toBeCloseTo(120, 10);
    expect(result.energyKWh).toBeCloseTo(6.9, 10);
    expect(result.dischargeKW).toBe(0);
  });

  it("discharges with the documented energy and loss vector", () => {
    const result = dispatchBattery({ ...base, criticalDemandKW: 120 });
    if (!result.ok) throw new Error(result.reason);
    expect(result.dischargeKW).toBeCloseTo(120, 10);
    expect(result.energyKWh).toBeCloseTo(5 - 2 / 0.9, 10);
    expect(result.batteryLossKWh).toBeCloseTo(2 / 0.9 - 2, 10);
    expect(result.chargeKW).toBe(0);
  });

  it("serves critical load before noncritical load during a deficit", () => {
    const result = dispatchBattery({ ...base, generationKW: 3, criticalDemandKW: 5, nonCriticalDemandKW: 7, battery: { ...base.battery, maxDischargeKW: 4 } });
    if (!result.ok) throw new Error(result.reason);
    expect(result.criticalServedKW).toBe(5);
    expect(result.nonCriticalServedKW).toBeCloseTo(2, 10);
    expect(result.criticalUnservedKW).toBe(0);
    expect(result.nonCriticalUnservedKW).toBeCloseTo(5, 10);
  });

  it.each([0, 10])("respects the SOC boundary at %s kWh", (energyKWh) => {
    const result = dispatchBattery({ ...base, generationKW: energyKWh === 0 ? 0 : 120, criticalDemandKW: energyKWh === 0 ? 120 : 0, battery: { ...base.battery, energyKWh } });
    if (!result.ok) throw new Error(result.reason);
    expect(result.energyKWh).toBe(energyKWh);
    expect(result.soc).toBe(energyKWh / 10);
    expect(result.chargeKW).toBe(0);
    expect(result.dischargeKW).toBe(0);
    expect(result.curtailmentKW).toBe(energyKWh === 10 ? 120 : 0);
    expect(result.criticalUnservedKW).toBe(energyKWh === 0 ? 120 : 0);
  });

  it.each([
    { generationKW: 100, criticalDemandKW: 4, nonCriticalDemandKW: 3, mode: "auto" },
    { generationKW: 2, criticalDemandKW: 8, nonCriticalDemandKW: 10, mode: "auto" },
    { generationKW: 100, criticalDemandKW: 4, nonCriticalDemandKW: 3, mode: "discharge" },
    { generationKW: 2, criticalDemandKW: 8, nonCriticalDemandKW: 10, mode: "reserve" },
  ] satisfies readonly Partial<BatteryDispatchInput>[])("conserves bus and battery energy for $mode", (scenario) => {
    const input = { ...base, ...scenario };
    const result = dispatchBattery(input);
    if (!result.ok) throw new Error(result.reason);
    expect(input.generationKW + result.dischargeKW).toBeCloseTo(result.criticalServedKW + result.nonCriticalServedKW + result.chargeKW + result.curtailmentKW + result.networkLossKW, 10);
    expect(input.criticalDemandKW + input.nonCriticalDemandKW).toBeCloseTo(result.criticalServedKW + result.nonCriticalServedKW + result.criticalUnservedKW + result.nonCriticalUnservedKW, 10);
    expect(input.battery.energyKWh + result.chargeKW / 60 - result.dischargeKW / 60 - result.batteryLossKWh).toBeCloseTo(result.energyKWh, 10);
  });

  it("keeps battery idle at zero time while dispatching generation", () => {
    const result = dispatchBattery({ ...base, dtS: 0, generationKW: 8, criticalDemandKW: 5 });
    if (!result.ok) throw new Error(result.reason);
    expect(result.energyKWh).toBe(5);
    expect(result.chargeKW).toBe(0);
    expect(result.dischargeKW).toBe(0);
    expect(result.criticalServedKW).toBe(5);
    expect(result.curtailmentKW).toBe(3);
  });

  it("has no battery losses at unit efficiency", () => {
    const result = dispatchBattery({ ...base, generationKW: 60, battery: { ...base.battery, chargeEfficiency: 1, dischargeEfficiency: 1 } });
    if (!result.ok) throw new Error(result.reason);
    expect(result.energyKWh).toBe(6);
    expect(result.batteryLossKWh).toBe(0);
  });

  it("limits charge by remaining capacity and discharge by stored energy", () => {
    const charge = dispatchBattery({ ...base, generationKW: 120, battery: { ...base.battery, energyKWh: 9.9 } });
    const discharge = dispatchBattery({ ...base, criticalDemandKW: 120, battery: { ...base.battery, energyKWh: 0.1 } });
    if (!charge.ok || !discharge.ok) throw new Error("unexpected error");
    expect(charge.energyKWh).toBeCloseTo(10, 10);
    expect(charge.curtailmentKW).toBeCloseTo(120 - 0.1 / 0.95 * 60, 10);
    expect(discharge.energyKWh).toBeCloseTo(0, 10);
    expect(discharge.criticalServedKW).toBeCloseTo(0.1 * 0.9 * 60, 10);
  });

  it.each([
    { dtS: -1 }, { dtS: NaN }, { generationKW: Infinity }, { criticalDemandKW: -1 },
    { battery: { ...base.battery, capacityKWh: 0 } }, { battery: { ...base.battery, energyKWh: 11 } },
    { battery: { ...base.battery, maxChargeKW: -1 } }, { battery: { ...base.battery, maxDischargeKW: -1 } },
    { battery: { ...base.battery, chargeEfficiency: 0 } }, { battery: { ...base.battery, dischargeEfficiency: 1.1 } },
  ])("rejects invalid inputs %#", (change) => {
    expect(dispatchBattery({ ...base, ...change })).toEqual({ ok: false, reason: "INVALID_INPUT" });
  });

  it.each([
    { criticalDemandKW: Number.MAX_VALUE, nonCriticalDemandKW: Number.MAX_VALUE },
    { generationKW: Number.MAX_VALUE, dtS: 7200, battery: { ...base.battery, maxChargeKW: Number.MAX_VALUE } },
    { dtS: Number.MIN_VALUE },
  ])("rejects unrepresentable arithmetic %#", (change) => {
    expect(dispatchBattery({ ...base, ...change })).toEqual({ ok: false, reason: "OVERFLOW" });
  });
});

describe("battery energy stays inside its physical range after rounding", () => {
  it("never leaves a tiny negative energy after a full discharge, so the next round can still resolve", () => {
    // Values from a replayed city game (ECO-112) where 0.4365959999999999 kWh drained to -5.55e-17.
    const drained = dispatchBattery({
      ...base, generationKW: 0, criticalDemandKW: 60, nonCriticalDemandKW: 40, dtS: 60, mode: "auto",
      battery: { energyKWh: 0.4365959999999999, capacityKWh: 2, maxChargeKW: 30, maxDischargeKW: 30, chargeEfficiency: 0.9, dischargeEfficiency: 0.8 },
    });
    if (!drained.ok) throw new Error(drained.reason);

    expect(drained.energyKWh).toBeGreaterThanOrEqual(0);
    expect(dispatchBattery({ ...base, battery: { ...base.battery, capacityKWh: 2, energyKWh: drained.energyKWh } }).ok).toBe(true);
  });

  it("never exceeds capacity after a full charge", () => {
    const filled = dispatchBattery({
      ...base, generationKW: 500, criticalDemandKW: 0, nonCriticalDemandKW: 0, dtS: 60, mode: "auto",
      battery: { energyKWh: 1.4999999999999, capacityKWh: 1.5, maxChargeKW: 30, maxDischargeKW: 30, chargeEfficiency: 0.9, dischargeEfficiency: 0.8 },
    });
    if (!filled.ok) throw new Error(filled.reason);

    expect(filled.energyKWh).toBeLessThanOrEqual(1.5);
  });
});
