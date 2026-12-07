export interface FocusableActionTarget {
  readonly disabled: boolean;
  focus(): void;
}

export interface SimulatedActionTargets {
  readonly load: FocusableActionTarget;
  readonly confirm: FocusableActionTarget;
  readonly reset: FocusableActionTarget;
}

export function focusNextSimulatedAction(targets: SimulatedActionTargets): void {
  const next = !targets.confirm.disabled
    ? targets.confirm
    : !targets.load.disabled
      ? targets.load
      : !targets.reset.disabled
        ? targets.reset
        : null;
  next?.focus();
}
