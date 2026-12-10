import { describe, expect, it } from "vitest";
import { defaultCityRules as rules } from "../src/application/city/cityRules";
import { ROUND_DURATION_MS } from "../src/application/round-session/createRoundClock";
import { getPhysicalScenario } from "../src/console/physicalScenario";

const html = import.meta.glob<string>("../index.html", { eager: true, query: "?raw", import: "default" })["../index.html"] ?? "";
const manual = html.slice(html.indexOf('id="game-manual-title"'));
const es = (value: number): string => value.toLocaleString("es-CO", { maximumFractionDigits: 2 });

describe("in-app manual matches the live city rules (S10)", () => {
  it("states the round length, objective, streak and population loss the code applies", () => {
    expect(manual).toContain(`reloj de ${ROUND_DURATION_MS / 1000} s`);
    expect(manual).toContain(`cobertura crítica ≥ ${es(rules.objective.criticalCoverage * 100)} % y total ≥ ${es(rules.objective.totalCoverage * 100)} %`);
    expect(rules.failureStreakToLose).toBe(2);
    expect(manual).toContain("dos rondas fallidas seguidas");
    expect(manual).toContain(`baja un ${es(rules.populationLossFraction * 100)} %`);
    expect(manual).toContain(`${rules.peoplePerHome} habitantes`);
  });

  it("states the build costs, demand, income, upgrades, crisis and repair the code applies", () => {
    expect(manual).toContain(`Vivienda ${es(rules.buildCostKWh.residential)} kWh, comercio ${es(rules.buildCostKWh.commercial)} kWh, industria ${es(rules.buildCostKWh.industrial)} kWh`);
    expect(manual).toContain(`vivienda +${es(rules.demandKW.residential.criticalKW)} kW críticos, comercio +${es(rules.demandKW.commercial.nonCriticalKW)} kW e industria +${es(rules.demandKW.industrial.nonCriticalKW)} kW`);
    expect(manual).toContain(`cada comercio da ${rules.coinsPerRound.commercial} y cada industria ${rules.coinsPerRound.industrial}`);
    expect(manual).toContain(`fotovoltaica +${es(rules.upgrades.pv.perLevel * 100)} % de área (${rules.upgrades.pv.cost} monedas)`);
    expect(manual).toContain(`batería +${es(rules.upgrades.battery.perLevel)} kWh (${rules.upgrades.battery.cost})`);
    expect(manual).toContain(`demanda ×${es(rules.crisis.demandMultiplier)}`);
    expect(manual).toContain(`reparación (${rules.repairCost} monedas)`);
    expect(manual).toContain(`durante ${rules.damage.sustainedMs / 1000} segundos la probabilidad es ${es((rules.damage.riskPoints.at(-1)?.risk ?? 0) * 100)} %`);
    expect(manual).not.toContain("seis edificios");
    expect(html).not.toMatch(/cartas? impresas?/);
  });

  it("states the per-round base demand and starting battery the scenario uses", () => {
    const normal = getPhysicalScenario("normal");
    const difficult = getPhysicalScenario("difficult");
    normal.rounds.forEach((round, index) => {
      expect(html).toContain(`ronda ${index + 1}: ${es(round.criticalDemandKW)} / ${es(round.nonCriticalDemandKW)} kW`);
    });
    expect(html).toContain(`en Normal, capacidad ${es(normal.battery.capacityKWh)} kWh y energía inicial ${es(normal.battery.energyKWh)} kWh`);
    expect(html).toContain(`en Difícil, capacidad ${es(difficult.battery.capacityKWh)} kWh y energía inicial ${es(difficult.battery.energyKWh)} kWh`);
  });

  it("states the ECO-114 market, research, card and emergency numbers the code applies", () => {
    expect(manual).toContain(`vender ${es(rules.market.lotKWh)} kWh de excedente a la ciudad vecina por ${rules.market.coinsPerLot} moneda`);
    expect(manual).toContain(`paneles bifaciales (${rules.research.bifacial.cost} monedas, +${es((rules.researchEffects.bifacialPvFactor - 1) * 100)} % solar)`);
    expect(manual).toContain(`turbina Kaplan (${rules.research.kaplan.cost}`);
    expect(manual).toContain(`batería de litio (${rules.research.lithium.cost}, carga al ${es(rules.researchEffects.lithiumChargeEfficiency * 100)} % y descarga al ${es(rules.researchEffects.lithiumDischargeEfficiency * 100)} %)`);
    expect(manual).toContain(`red inteligente (${rules.research.smartGrid.cost}`);
    expect(manual).toContain(`de ×${es(rules.crisis.demandMultiplier)} a ×${es(rules.emergencyCrisisMultiplier)}`);
    expect(manual).toContain(`Río protegido (+${es(rules.cards["protected-river"].ecologicalExtraM3s)} m³/s de caudal ecológico, +${rules.cards["protected-river"].coinsOnSuccess} si cumplen)`);
  });
});
