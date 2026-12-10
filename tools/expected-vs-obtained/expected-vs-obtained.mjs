// Independent recalculation of the six-round board session (ECO109-28, 2026-12-09).
// It does not import the game code: it applies the equations of docs/02 by hand to
// the inputs recorded that day and compares them with the values the game reported.
// Parameters are the ones in src/console/physicalScenario.ts at commit 4b40dab.

const hydro = { ecoMinM3s: 1, turbineMaxM3s: 3, grossHeadM: 20, lossS2PerM5: 0.1, eta: 0.8, rho: 1000, g: 9.81 };
const pv = { areaM2: 100, etaRef: 0.2, betaPerK: 0.004, alpha: 0.9, hWm2K: 10, capacityJK: 1e6, dtS: 60 };
const battery = { capacityKWh: 10, initialKWh: 2, chargeEta: 0.9 };
const airC = 20.9; // measured by the DS18B20 during the session: 20.88-20.94 C

// Inputs recorded per round (requested flow, river, irradiance band) and game outputs.
export const rounds = [
  { round: 1, event: "Condición base", requestedM3s: 2.8, riverM3s: 4, irradianceWm2: 1000, obtained: { turbineM3s: 2.8, bypassM3s: 1.2, hydroKW: 421.66, pvKW: 20 } },
  { round: 2, event: "Temperatura elevada", requestedM3s: 2.9, riverM3s: 4, irradianceWm2: 300, obtained: { turbineM3s: 2.9, bypassM3s: 1.1, hydroKW: 436.12, pvKW: 5.91 } },
  { round: 3, event: "Río bajo", requestedM3s: 1.56, riverM3s: 1.5, irradianceWm2: 300, obtained: { turbineM3s: 0.5, bypassM3s: 1, hydroKW: 78.38, pvKW: 5.89 } },
  { round: 4, event: "Pico de demanda", requestedM3s: 1.56, riverM3s: 4, irradianceWm2: 300, obtained: { turbineM3s: 1.56, bypassM3s: 2.44, hydroKW: 242.59, pvKW: 5.87 } },
  { round: 5, event: "Luz reducida", requestedM3s: 1.56, riverM3s: 4, irradianceWm2: 300, obtained: { turbineM3s: 1.56, bypassM3s: 2.44, hydroKW: 242.18, pvKW: 5.85 } },
  { round: 6, event: "Combinación fija", requestedM3s: 0.86, riverM3s: 1.5, irradianceWm2: 300, obtained: { turbineM3s: 0.5, bypassM3s: 1, hydroKW: 78.38, pvKW: 5.84 } },
];

export function expectedRounds() {
  let cellC = 25;
  return rounds.map((r) => {
    const turbineM3s = Math.min(r.requestedM3s, hydro.turbineMaxM3s, Math.max(0, r.riverM3s - hydro.ecoMinM3s));
    const netHeadM = Math.max(0, hydro.grossHeadM - hydro.lossS2PerM5 * turbineM3s ** 2);
    const hydroKW = hydro.eta * hydro.rho * hydro.g * turbineM3s * netHeadM / 1000;
    const pvW = pv.areaM2 * r.irradianceWm2 * pv.etaRef * Math.max(0, 1 - pv.betaPerK * (cellC - 25));
    const absorbedW = pv.alpha * pv.areaM2 * r.irradianceWm2;
    const convectionW = pv.hWm2K * pv.areaM2 * (cellC - airC);
    const startCellC = cellC;
    cellC += pv.dtS * (absorbedW - convectionW - pvW) / pv.capacityJK;
    return { ...r, expected: { turbineM3s, bypassM3s: r.riverM3s - turbineM3s, hydroKW, pvKW: pvW / 1000, cellC: startCellC } };
  });
}

// Round 6 charged the battery at 24.22 kW for 60 s.
export const expectedBatteryPercent = 100 * (battery.initialKWh + 24.22 * (60 / 3600) * battery.chargeEta) / battery.capacityKWh;

if (import.meta.url === `file://${process.argv[1]}`) {
  const pct = (e, o) => (e === 0 ? 0 : (100 * (o - e)) / e);
  for (const r of expectedRounds()) {
    const e = r.expected; const o = r.obtained;
    console.log([r.round, r.event, e.turbineM3s.toFixed(2), o.turbineM3s, e.bypassM3s.toFixed(2), o.bypassM3s,
      e.hydroKW.toFixed(2), o.hydroKW, pct(e.hydroKW, o.hydroKW).toFixed(2) + "%",
      e.cellC.toFixed(2), e.pvKW.toFixed(2), o.pvKW, pct(e.pvKW, o.pvKW).toFixed(2) + "%"].join(" | "));
  }
  console.log("battery % after round 6:", expectedBatteryPercent.toFixed(2), "(obtained 23.63)");
}
