import type { ChallengeLive } from "../application/city/challenges";
import type { CityRules } from "../application/city/cityRules";
import type { CityGameSnapshot } from "../application/city/createCityGame";
import type { CityGameOutcome } from "../application/city/resolveCityGameOutcome";
import type { RoundClockPhase } from "../application/round-session/createRoundClock";
import type { ChallengeViewModel } from "./createChallengeViewModel";

export type NarratorMood = "happy" | "worried" | "alarm" | "celebrate" | "sad";
export type NarratorAnchor = "river" | "turbine" | "battery" | "sun" | "city";
/** anchor: where the small Gotita stands inside the scene while saying it. */
export type NarratorViewModel = Readonly<{ mood: NarratorMood; text: string; anchor: NarratorAnchor }>;

const number = (value: number): string => value.toLocaleString("es-CO", { maximumFractionDigits: 1 });

/** ECO-114 S8: Gotita, a water drop that comments on the most important thing happening right now. */
export function createNarratorViewModel(input: Readonly<{
  phase: RoundClockPhase;
  outcome: CityGameOutcome;
  game: CityGameSnapshot;
  rules: CityRules;
  challenge: ChallengeViewModel;
  live: ChallengeLive | null;
  requestedM3s: number | null;
}>): NarratorViewModel {
  const speech = speak(input);
  return { ...speech, anchor: anchorFor(input, speech.text) };
}

const CHALLENGE_ANCHOR = { cloud: "sun", sun: "sun", heat: "city", pulse: "turbine", emergency: "city", hospital: "city", factory: "city", school: "battery" } as const;

function anchorFor(input: Parameters<typeof createNarratorViewModel>[0], text: string): NarratorAnchor {
  if (input.challenge.kind !== null) return CHALLENGE_ANCHOR[input.challenge.kind];
  if (/turbina/.test(text)) return "turbine";
  if (/objetivo|Crisis|gente|misión/.test(text)) return "city";
  if (/batería/.test(text)) return "battery";
  if (/investigar/.test(text)) return "sun";
  if (/ciudad|excedente/.test(text)) return "city";
  return "river";
}

function speak(input: Parameters<typeof createNarratorViewModel>[0]): Readonly<{ mood: NarratorMood; text: string }> {
  const { phase, outcome, game, rules, challenge, live, requestedM3s } = input;
  const { city } = game;
  if (outcome.status === "victory") return { mood: "celebrate", text: "¡Lo logramos! La ciudad brilla y el río sigue sano. ¡Qué gran equipo!" };
  if (outcome.status === "defeat") return { mood: "sad", text: outcome.cause === "exodus" ? "La gente se fue… Probemos otra vez cuidando el objetivo de cada ronda." : "La ciudad aguantó, pero la misión no se cumplió. ¡La próxima sale!" };
  if (challenge.status === "won") return { mood: "celebrate", text: `¡Bien hecho! ${challenge.detail}` };
  if (challenge.status === "lost") return { mood: "sad", text: `Uy, el reto no salió (${challenge.detail}). ¡Ya vendrá otro!` };
  if (challenge.status === "active") return { mood: "worried", text: `¡Rápido! ${challenge.prompt}` };
  const running = phase === "running" || phase === "paused";
  if (city.hydroDamaged) return { mood: "alarm", text: `¡Auch! La turbina está rota y no genera. Repararla cuesta ${number(rules.repairCost)} monedas.` };
  if (running && requestedM3s !== null && requestedM3s / rules.damage.nominalM3s > 1.3) return { mood: "alarm", text: "¡Cuidado! Con tanta agua la turbina se puede romper. Bajen un poco la perilla." };
  if (running && game.plan?.crisis === true) return { mood: "worried", text: "¡Crisis en la ciudad! Todos consumen más esta ronda: usen bien la batería." };
  if (running && live !== null && !live.objectiveMet) return { mood: "worried", text: "Con estos ajustes no cumplimos el objetivo… Más agua o descargar la batería puede ayudar." };
  if (running && live !== null && live.soc < 0.2) return { mood: "worried", text: "La batería está casi vacía. Si sobra energía, pongan «Carga»." };
  if (city.surplusKWh + 1e-9 >= rules.buildCostKWh.residential) return { mood: "happy", text: `Tenemos ${number(city.surplusKWh)} kWh de excedente: ¿construimos una vivienda o lo vendemos a la ciudad vecina?` };
  const cheapestResearch = Math.min(...Object.entries(rules.research).filter(([kind]) => !city.research[kind as keyof typeof city.research]).map(([, { happiness }]) => happiness));
  if (city.happiness >= cheapestResearch) return { mood: "happy", text: `La ciudad está contenta: con ${number(city.happiness)} puntos de felicidad podemos investigar una tecnología nueva. ¡Miren «Investigación»!` };
  if (phase === "ready") return { mood: "happy", text: "¡Hola, soy Gotita! Elijan una carta si quieren y pulsen «Iniciar ronda»." };
  if (phase === "review") return { mood: "happy", text: "Ronda guardada. Revisen qué pasó y, cuando estén listos, «Siguiente ronda»." };
  return { mood: "happy", text: "¡Todo en orden! La ciudad tiene energía y el río corre tranquilo." };
}
