const MAX_SEED = 0xffff_ffff;

/** Seed from the page address (`?semilla=1234`), so a facilitator can replay a game; null when absent or invalid. */
export function parseSeedParam(search: string): number | null {
  const raw = new URLSearchParams(search).get("semilla");
  if (raw === null || !/^\d{1,10}$/.test(raw)) return null;
  const seed = Number(raw);
  return seed <= MAX_SEED ? seed : null;
}

/** A replay seed when the address gives one, otherwise a fresh one from the clock. */
export function chooseSeed(search: string, nowMs: number): number {
  return parseSeedParam(search) ?? (nowMs >>> 0);
}
