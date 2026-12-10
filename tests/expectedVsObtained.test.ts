import { describe, expect, it } from "vitest";

import { expectedBatteryPercent, expectedRounds } from "../tools/expected-vs-obtained/expected-vs-obtained.mjs";

describe("expected vs obtained, six-round board session ECO109-28", () => {
  const rows = expectedRounds();

  it("reproduces the turbine and bypass flows exactly, including the ecological limit", () => {
    for (const { expected, obtained } of rows) {
      expect(expected.turbineM3s).toBeCloseTo(obtained.turbineM3s, 2);
      expect(expected.bypassM3s).toBeCloseTo(obtained.bypassM3s, 2);
      expect(expected.bypassM3s).toBeGreaterThanOrEqual(1);
    }
  });

  it("matches hydro power within 0.5 % (flows were logged with two decimals)", () => {
    for (const { expected, obtained } of rows) {
      expect(Math.abs(obtained.hydroKW - expected.hydroKW) / expected.hydroKW).toBeLessThan(0.005);
    }
  });

  it("matches solar power within 0.2 % with the cell heating from 25 C", () => {
    for (const { expected, obtained } of rows) {
      expect(Math.abs(obtained.pvKW - expected.pvKW) / expected.pvKW).toBeLessThan(0.002);
    }
    expect(rows[1].expected.cellC).toBeCloseTo(28.96, 1);
  });

  it("matches the battery charge after round 6", () => {
    expect(expectedBatteryPercent).toBeCloseTo(23.63, 2);
  });
});
