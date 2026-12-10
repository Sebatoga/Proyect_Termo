/** ECO-116: plain-language battery modes, shared by the on-screen buttons and the board button readout. */
export type BatteryModeId = "idle" | "auto" | "charge" | "reserve" | "discharge";

export const BATTERY_MODE_COPY: Readonly<Record<BatteryModeId, Readonly<{ icon: string; title: string; does: string; when: string }>>> = {
  auto: {
    icon: "🔄", title: "Automático",
    does: "Guarda la energía que sobra y la entrega a la ciudad cuando falta.",
    when: "La opción segura para casi todas las rondas.",
  },
  reserve: {
    icon: "⬆️", title: "Solo cargar",
    does: "Guarda la energía que sobra y no entrega nada, aunque falte.",
    when: "Úsenlo en rondas tranquilas para llenarla antes de una crisis.",
  },
  charge: {
    icon: "⬆️", title: "Cargar",
    does: "Guarda la energía que sobra y no entrega nada, aunque falte.",
    when: "Úsenlo en rondas tranquilas para llenarla antes de una crisis.",
  },
  discharge: {
    icon: "⬇️", title: "Solo entregar",
    does: "Entrega lo guardado para cubrir lo que falta y no guarda nada.",
    when: "Úsenlo en rondas difíciles, cuando la ciudad necesita más energía.",
  },
  idle: {
    icon: "⏸️", title: "Apagada",
    does: "Ni guarda ni entrega: lo que sobra queda como excedente para construir o vender.",
    when: "Solo si quieren juntar excedente; dejarla apagada en rondas difíciles suele hacer perder.",
  },
};

/** Order of the board's battery button: each press moves to the next mode. */
export const BOARD_BATTERY_CYCLE: readonly BatteryModeId[] = ["idle", "charge", "discharge"];

export function describeBatteryMode(mode: BatteryModeId): string {
  const copy = BATTERY_MODE_COPY[mode];
  return `${copy.icon} ${copy.title}: ${copy.does} ${copy.when}`;
}

export function nextBoardBatteryMode(mode: BatteryModeId): BatteryModeId {
  const index = BOARD_BATTERY_CYCLE.indexOf(mode);
  return BOARD_BATTERY_CYCLE[(index + 1) % BOARD_BATTERY_CYCLE.length] ?? "idle";
}
