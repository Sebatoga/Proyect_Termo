import { describe, expect, it } from "vitest";
import { diffFx } from "../src/console/sceneFx";

describe("floating numbers from city changes (ECO-115 S2)", () => {
  const base = { coins: 10, population: 20, surplusKWh: 0.4 };
  it("floats coin jumps, population changes and spent surplus", () => {
    expect(diffFx(base, { coins: 15, population: 24, surplusKWh: 0.1 })).toEqual([
      { text: "+5 🪙", anchor: "city", tone: "gain" },
      { text: "+4 👤", anchor: "city", tone: "gain" },
      { text: "−0,3 kWh", anchor: "battery", tone: "loss" },
    ]);
    expect(diffFx(base, { coins: 6, population: 15, surplusKWh: 0.4 }).map(({ text }) => text)).toEqual(["−4 🪙", "−5 👤"]);
  });
  it("ignores the slow live earnings and the first frame", () => {
    expect(diffFx(base, { coins: 10.02, population: 20, surplusKWh: 0.401 })).toEqual([]);
    expect(diffFx(null, base)).toEqual([]);
  });
});
