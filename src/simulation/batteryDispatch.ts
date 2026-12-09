/** Provisional educational model (docs/02 E); parameters require scenario calibration. */
export type BatteryDispatchInput = Readonly<{
  generationKW: number;
  criticalDemandKW: number;
  nonCriticalDemandKW: number;
  dtS: number;
  mode: "idle" | "auto" | "charge" | "reserve" | "discharge";
  battery: Readonly<{
    energyKWh: number;
    capacityKWh: number;
    maxChargeKW: number;
    maxDischargeKW: number;
    chargeEfficiency: number;
    dischargeEfficiency: number;
  }>;
}>;

export type BatteryDispatchResult =
  | Readonly<{
      ok: true;
      energyKWh: number;
      soc: number;
      chargeKW: number;
      dischargeKW: number;
      batteryLossKWh: number;
      criticalServedKW: number;
      nonCriticalServedKW: number;
      criticalUnservedKW: number;
      nonCriticalUnservedKW: number;
      curtailmentKW: number;
      networkLossKW: number;
    }>
  | Readonly<{ ok: false; reason: "INVALID_INPUT" | "OVERFLOW" }>;

/** Power is constant during dtS. Idle mode leaves storage unchanged but still dispatches the bus.
 * No network losses are modeled. Reserve charges only; discharge mode discharges only.
 */
export function dispatchBattery(input: BatteryDispatchInput): BatteryDispatchResult {
  const { generationKW, criticalDemandKW, nonCriticalDemandKW, dtS, mode, battery } = input;
  const { energyKWh, capacityKWh, maxChargeKW, maxDischargeKW, chargeEfficiency, dischargeEfficiency } = battery;
  if (![generationKW, criticalDemandKW, nonCriticalDemandKW, dtS, energyKWh, capacityKWh,
    maxChargeKW, maxDischargeKW, chargeEfficiency, dischargeEfficiency].every(Number.isFinite)
    || generationKW < 0 || criticalDemandKW < 0 || nonCriticalDemandKW < 0 || dtS < 0
    || capacityKWh <= 0 || energyKWh < 0 || energyKWh > capacityKWh
    || maxChargeKW < 0 || maxDischargeKW < 0 || chargeEfficiency <= 0 || chargeEfficiency > 1
    || dischargeEfficiency <= 0 || dischargeEfficiency > 1
    || (mode !== "idle" && mode !== "auto" && mode !== "charge"
      && mode !== "reserve" && mode !== "discharge")) {
    return { ok: false, reason: "INVALID_INPUT" };
  }
  const dtH = dtS / 3600;
  const demandKW = criticalDemandKW + nonCriticalDemandKW;
  if (!Number.isFinite(demandKW) || (dtS > 0 && dtH === 0)) return { ok: false, reason: "OVERFLOW" };
  const surplusKW = Math.max(0, generationKW - demandKW);
  const deficitKW = Math.max(0, demandKW - generationKW);
  // Energy limits are evaluated in energy units to avoid dividing by a tiny timestep.
  const requestedChargeKWh = Math.min(surplusKW, maxChargeKW) * dtH;
  const requestedDischargeKWh = Math.min(deficitKW, maxDischargeKW) * dtH;
  if (![requestedChargeKWh, requestedDischargeKWh].every(Number.isFinite)) return { ok: false, reason: "OVERFLOW" };
  const availableDischargeKWh = energyKWh * dischargeEfficiency;
  const chargeEnergyKWh = dtH > 0 && (mode === "auto" || mode === "charge" || mode === "reserve")
    ? Math.min(requestedChargeKWh * chargeEfficiency, capacityKWh - energyKWh) : 0;
  const dischargedEnergyKWh = dtH > 0 && (mode === "auto" || mode === "discharge")
    ? Math.min(requestedDischargeKWh, availableDischargeKWh) / dischargeEfficiency : 0;
  const chargeBusKWh = chargeEnergyKWh / chargeEfficiency;
  const dischargeBusKWh = dischargedEnergyKWh * dischargeEfficiency;
  const chargeKW = dtH > 0 ? chargeBusKWh / dtH : 0;
  const dischargeKW = dtH > 0 ? dischargeBusKWh / dtH : 0;
  // Charge and discharge are already bounded by the free capacity and the stored energy, so the
  // result lies in [0, capacity] exactly; the clamp only removes floating-point drift (e.g. -5.6e-17
  // after a full discharge), which would otherwise make the next round reject its own battery state.
  const nextEnergyKWh = Math.min(capacityKWh, Math.max(0, energyKWh + chargeEnergyKWh - dischargedEnergyKWh));
  const batteryLossKWh = chargeBusKWh - chargeEnergyKWh + dischargedEnergyKWh - dischargeBusKWh;
  const availableKW = generationKW + dischargeKW;
  const criticalServedKW = Math.min(criticalDemandKW, availableKW);
  const nonCriticalServedKW = Math.min(nonCriticalDemandKW, availableKW - criticalServedKW);
  const curtailmentKW = surplusKW - chargeKW;
  if (![chargeEnergyKWh, dischargedEnergyKWh, chargeBusKWh, dischargeBusKWh, chargeKW, dischargeKW,
    nextEnergyKWh, batteryLossKWh, availableKW, criticalServedKW, nonCriticalServedKW, curtailmentKW].every(Number.isFinite)) {
    return { ok: false, reason: "OVERFLOW" };
  }
  return {
    ok: true, energyKWh: nextEnergyKWh, soc: nextEnergyKWh / capacityKWh,
    chargeKW, dischargeKW, batteryLossKWh, criticalServedKW, nonCriticalServedKW,
    criticalUnservedKW: criticalDemandKW - criticalServedKW,
    nonCriticalUnservedKW: nonCriticalDemandKW - nonCriticalServedKW,
    curtailmentKW, networkLossKW: 0,
  };
}
