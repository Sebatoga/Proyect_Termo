import { createCityGame } from "../application/city/createCityGame";
import type { CityGame } from "../application/city/createCityGame";
import { rollHydroDamage } from "../application/city/cityRisk";
import type { HydroDamageRoll } from "../application/city/cityRisk";
import type { BuildingKind, CityRules, UpgradeKind } from "../application/city/cityRules";
import type { PhysicalHostBridge } from "../application/round-session/createPhysicalHostBridge";
import type { PhysicalSessionOptions } from "../application/round-session/createPhysicalRoundSession";
import type { RoundClockPhase } from "../application/round-session/createRoundClock";
import { createCityPanelViewModel } from "./createCityPanelViewModel";
import type { CityActionId } from "./createCityPanelViewModel";
import { renderCityPanel } from "./renderCityPanel";
import type { CityPanelTargets } from "./renderCityPanel";

export type CityMount = Readonly<{
  startRound: () => void;
  afterRound: () => boolean;
  roll: (input: Readonly<{ requestedM3s: number; sustainedMs: number; survivedRisk: number; escalation: number }>) => HydroDamageRoll;
  damaged: (uptimeFraction: number) => void;
  thresholdM3s: number;
  windowMs: number;
  render: () => void;
  reset: () => void;
}>;

const REASONS = {
  INSUFFICIENT_SURPLUS: "Falta energía excedente.",
  INSUFFICIENT_COINS: "Faltan monedas.",
  MAX_LEVEL: "Ya está en el nivel máximo.",
  NOT_DAMAGED: "La hidroeléctrica no está dañada.",
} as const;
const DONE = {
  "build-residential": "Construyeron una vivienda.", "build-commercial": "Construyeron una zona comercial.", "build-industrial": "Construyeron una zona industrial.",
  "upgrade-pv": "Mejoraron la fotovoltaica.", "upgrade-hydro": "Mejoraron la hidroeléctrica.", "upgrade-battery": "Mejoraron la batería.", "repair-hydro": "Repararon la hidroeléctrica.",
} as const satisfies Record<CityActionId, string>;

export function mountCityGame(options: Readonly<{
  targets: CityPanelTargets;
  rules: CityRules;
  scenario: () => PhysicalSessionOptions;
  bridge: () => PhysicalHostBridge;
  phase: () => RoundClockPhase;
  seed: () => number;
  onChange: () => void;
}>): CityMount {
  const { targets, rules, scenario, bridge, phase, seed, onChange } = options;
  let currentSeed = seed();
  const create = (): CityGame => createCityGame({ rules, seed: currentSeed, scenario: scenario(), bridge });
  let game = create();

  const render = (): void => {
    renderCityPanel(targets, createCityPanelViewModel({ game: game.snapshot(), rules, phase: phase(), roundIndex: bridge().snapshot().physical.roundIndex }));
  };
  const act = (id: CityActionId): void => {
    const [kind, name] = id.split("-") as ["build" | "upgrade" | "repair", string];
    const result = kind === "build" ? game.build(name as BuildingKind)
      : kind === "upgrade" ? game.upgrade(name as UpgradeKind)
        : game.repair();
    targets.message.textContent = result.ok ? DONE[id] : REASONS[result.reason];
    onChange();
  };
  for (const [id, { button }] of Object.entries(targets.actions) as [CityActionId, CityPanelTargets["actions"][CityActionId]][]) {
    button.addEventListener("click", () => { act(id); });
  }

  return {
    startRound() { game.planRound(); },
    afterRound() { return game.closeRound().status === "defeat"; },
    roll: (input) => rollHydroDamage({ seed: currentSeed, roundIndex: bridge().snapshot().physical.roundIndex, ...input }, rules),
    damaged(uptimeFraction) {
      game.damageHydro(uptimeFraction);
      onChange();
    },
    thresholdM3s: rules.damage.nominalM3s * 0.5,
    windowMs: rules.damage.sustainedMs,
    render,
    reset() {
      currentSeed = seed();
      game = create();
      targets.message.textContent = "";
    },
  };
}
