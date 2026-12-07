import { describe, expect, it } from "vitest";

describe("product layer constraints", () => {
  const sources = import.meta.glob<string>("../src/**/*.{ts,mjs}", {
    eager: true,
    query: "?raw",
    import: "default",
  });

  it("keeps application and mapper layers independent from presentation runtimes", () => {
    const nonPresentation = Object.entries(sources)
      .filter(([path]) => path.includes("/application/") || path.includes("/infrastructure/"))
      .map(([, source]) => source)
      .join("\n");
    const mapper = sources["../src/console/createRoundConsoleViewModel.ts"];

    expect(nonPresentation).not.toMatch(/phaser|document|window|HTMLElement|Canvas|from\s+["']node:|process\.|\bBuffer\b/i);
    expect(mapper).not.toMatch(/phaser/i);
  });

  it("does not import reference tools or excluded product behavior", () => {
    const allSources = Object.values(sources).join("\n");

    expect(allSources).not.toMatch(/from\s+["'][^"']*tools\//);
    const excludedBehavior = new RegExp([
      "Web" + "Socket",
      "XMLHttp" + "Request",
      "Event" + "Source",
      "send" + "Beacon",
      "import" + "Scripts",
      "fe" + "tch\\(",
      "localStorage",
      "Math\\.random",
      "resolveRound",
    ].join("|"));
    expect(allSources).not.toMatch(excludedBehavior);

    const applicationAndSimulation = Object.entries(sources)
      .filter(([path]) => path.includes("/application/") || path.includes("/simulation/"))
      .map(([, source]) => source)
      .join("\n");
    expect(applicationAndSimulation).not.toMatch(/navigator\.serial|WebSerialProvider|WebSerialPort|requestPort/);
  });
});
