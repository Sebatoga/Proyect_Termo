import { describe, expect, it } from "vitest";
import { chooseSeed, parseSeedParam } from "../src/console/gameSeed";

describe("game seed from the address (S9)", () => {
  it("replays the seed written in the address", () => {
    expect(parseSeedParam("?semilla=4242")).toBe(4242);
    expect(parseSeedParam("?x=1&semilla=0")).toBe(0);
    expect(parseSeedParam("?semilla=4294967295")).toBe(4294967295);
    expect(chooseSeed("?semilla=7", 123_456)).toBe(7);
  });

  it.each(["", "?semilla=", "?semilla=-1", "?semilla=1.5", "?semilla=abc", "?semilla=4294967296", "?semilla=99999999999", "?semilla=1e3"])(
    "ignores the invalid address %s and falls back to the clock",
    (search) => {
      expect(parseSeedParam(search)).toBeNull();
      expect(chooseSeed(search, 2 ** 32 + 5)).toBe(5);
    },
  );
});
