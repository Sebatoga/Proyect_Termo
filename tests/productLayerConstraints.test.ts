import { describe, expect, it } from "vitest";

describe("product layer constraints", () => {
  const sources = import.meta.glob<string>("../src/**/*.{ts,mjs}", {
    eager: true,
    query: "?raw",
    import: "default",
  });

  it("keeps application and infrastructure layers independent from presentation runtimes", () => {
    const nonPresentation = Object.entries(sources)
      .filter(([path]) => path.includes("/application/") || path.includes("/infrastructure/"))
      .map(([, source]) => source)
      .join("\n");

    expect(nonPresentation).not.toMatch(/phaser|\bdocument\b|\bwindow\b|HTMLElement|Canvas|from\s+["']node:|process\.|\bBuffer\b/i);
  });

  it("keeps application and simulation independent from infrastructure and console adapters", () => {
    const declarations = import.meta.glob<string>("../src/**/*.d.mts", {
      eager: true,
      query: "?raw",
      import: "default",
    });
    const offenders = Object.entries({ ...sources, ...declarations })
      .filter(([path]) => path.includes("/application/") || path.includes("/simulation/"))
      .filter(([, source]) => /from\s+["'][^"']*\/(infrastructure|console)\//.test(source))
      .map(([path]) => path);

    expect(offenders).toEqual([]);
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
