import { CHALLENGES } from "../application/city/challenges";
import type { ChallengeKind, ChallengeState } from "../application/city/challenges";

const number = (value: number): string => value.toLocaleString("es-CO", { maximumFractionDigits: 1 });

export const CHALLENGE_TEXT: Readonly<Record<ChallengeKind, Readonly<{ title: string; prompt: string }>>> = {
  cloud: { title: "☁ ¡Prueba de nube!", prompt: "Tapen la fotorresistencia y mantengan la ciudad con energía durante 8 s." },
  sun: { title: "☀ ¡Sol pleno!", prompt: "Iluminen la fotorresistencia con la linterna durante 8 s." },
  heat: { title: "🔥 ¡Ola de calor!", prompt: "Calienten el sensor de temperatura con la mano (+2 °C) durante 5 s." },
  pulse: { title: "🌊 ¡Pulso de la turbina!", prompt: "Sigan la marca amarilla con la perilla durante 20 s: la ciudad cambia su consumo." },
  emergency: { title: "🚨 ¡Emergencia de crisis!", prompt: "Pulsen 3 veces el botón de batería (o «Arrancar reserva») en 6 s para que la ciudad baje su consumo." },
  hospital: { title: "🏥 Pedido del hospital", prompt: "Necesita energía estable: cobertura crítica al 100 % durante 20 s seguidos." },
  factory: { title: "🏭 Pedido de la fábrica", prompt: "Pide turno extra: mantengan la cobertura total en 90 % o más durante 15 s." },
  school: { title: "🏫 Pedido de la escuela", prompt: "Quiere la batería al menos al 50 % cuando terminen 20 s." },
};

export type ChallengeViewModel = Readonly<{
  visible: boolean;
  kind: ChallengeKind | null;
  status: "idle" | "active" | "won" | "lost";
  title: string;
  prompt: string;
  progress: number;
  detail: string;
  gauge: Readonly<{ target: number; current: number | null }> | null;
  pressVisible: boolean;
}>;

const rewardText = (state: ChallengeState): string => {
  const { coins = 0, population = 0, emergency = false } = state.reward;
  if (emergency) return "Reserva activada: la demanda de la crisis baja esta ronda.";
  const parts = [coins > 0 ? `+${number(coins)} monedas` : "", population < 0 ? `${population} habitantes` : ""].filter(Boolean);
  return parts.length > 0 ? parts.join(", ") : "sin premio";
};

/** ECO-114: banner for the live challenge: what to do, progress, and the result for a few seconds. */
export function createChallengeViewModel(input: Readonly<{ active: ChallengeState | null; result: ChallengeState | null; requestedM3s: number | null; device: boolean }>): ChallengeViewModel {
  const { active, result, requestedM3s, device } = input;
  if (active !== null) {
    const spec = CHALLENGES[active.kind];
    const goal = spec.holdMs > 0 && active.kind !== "pulse" ? active.holdMs / spec.holdMs : active.elapsedMs / spec.windowMs;
    const left = Math.max(0, Math.ceil((spec.windowMs - active.elapsedMs) / 1000));
    const extra = active.kind === "emergency" ? ` Pulsaciones: ${active.presses}/3.` : active.kind === "pulse" ? ` En la marca: ${number(active.holdMs / 1000)} s.` : "";
    return {
      visible: true, kind: active.kind, status: "active", title: CHALLENGE_TEXT[active.kind].title, prompt: CHALLENGE_TEXT[active.kind].prompt,
      progress: Math.min(1, Math.max(0, active.kind === "emergency" ? active.presses / 3 : goal)), detail: `Quedan ${left} s.${extra}`,
      gauge: active.kind === "pulse" && active.targetM3s !== null ? { target: active.targetM3s, current: requestedM3s } : null,
      pressVisible: active.kind === "emergency" && !device,
    };
  }
  if (result !== null) {
    const won = result.status === "won";
    return {
      visible: true, kind: result.kind, status: won ? "won" : "lost", title: CHALLENGE_TEXT[result.kind].title,
      prompt: won ? "¡Lo lograron!" : "No se logró esta vez.", progress: won ? 1 : 0, detail: rewardText(result), gauge: null, pressVisible: false,
    };
  }
  return { visible: false, kind: null, status: "idle", title: "", prompt: "", progress: 0, detail: "", gauge: null, pressVisible: false };
}
