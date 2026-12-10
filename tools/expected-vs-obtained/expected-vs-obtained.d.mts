export interface RoundValues {
  readonly turbineM3s: number;
  readonly bypassM3s: number;
  readonly hydroKW: number;
  readonly pvKW: number;
}

export interface RecordedRound {
  readonly round: number;
  readonly event: string;
  readonly requestedM3s: number;
  readonly riverM3s: number;
  readonly irradianceWm2: number;
  readonly obtained: RoundValues;
}

export interface ComparedRound extends RecordedRound {
  readonly expected: RoundValues & { readonly cellC: number };
}

export const rounds: readonly RecordedRound[];
export function expectedRounds(): ComparedRound[];
export const expectedBatteryPercent: number;
