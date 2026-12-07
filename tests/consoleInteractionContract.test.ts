import { describe, expect, it } from "vitest";

import { focusNextSimulatedAction } from "../src/console/focusNextSimulatedAction";

describe("simulated action focus", () => {
  const button = (disabled: boolean, name: string, calls: string[]) => ({
    disabled,
    focus: () => calls.push(name),
  });

  it.each([
    [false, true, true, "load"],
    [true, false, true, "confirm"],
    [true, true, false, "reset"],
  ] as const)("focuses the single enabled next action", (
    loadDisabled,
    confirmDisabled,
    resetDisabled,
    expected,
  ) => {
    const calls: string[] = [];

    focusNextSimulatedAction({
      load: button(loadDisabled, "load", calls),
      confirm: button(confirmDisabled, "confirm", calls),
      reset: button(resetDisabled, "reset", calls),
    });

    expect(calls).toEqual([expected]);
  });

  it("uses confirmation, load, then reset as a deterministic priority", () => {
    const calls: string[] = [];

    focusNextSimulatedAction({
      load: button(false, "load", calls),
      confirm: button(false, "confirm", calls),
      reset: button(false, "reset", calls),
    });

    expect(calls).toEqual(["confirm"]);
  });

  it("does not move focus when every action is disabled", () => {
    const calls: string[] = [];

    focusNextSimulatedAction({
      load: button(true, "load", calls),
      confirm: button(true, "confirm", calls),
      reset: button(true, "reset", calls),
    });

    expect(calls).toEqual([]);
  });
});

describe("console interaction markup", () => {
  const html = import.meta.glob<string>("../index.html", {
    eager: true,
    query: "?raw",
    import: "default",
  })["../index.html"];

  it("groups native actions with an explicit legend and help relation", () => {
    expect(html).toMatch(
      /<fieldset[\s\S]*class="simulation-actions"[\s\S]*aria-describedby="simulation-actions-help"[\s\S]*>/,
    );
    expect(html).toContain("<legend>Acciones de la prueba simulada</legend>");
    expect(html).toContain('id="simulation-actions-help"');
  });

  it.each([
    "load-simulated-input",
    "confirm-simulated-round",
    "reset-simulated-session",
  ])("keeps %s as a native non-submit button", (id) => {
    expect(html).toMatch(new RegExp(`<button id="${id}" type="button"`));
  });
});

describe("skip navigation markup", () => {
  const html = import.meta.glob<string>("../index.html", {
    eager: true,
    query: "?raw",
    import: "default",
  })["../index.html"];

  it("places a descriptive skip link before the main landmark", () => {
    const skipIndex = html.indexOf(
      '<a class="skip-link" href="#main-content">Saltar al contenido principal</a>',
    );
    const mainIndex = html.indexOf("<main");

    expect(skipIndex).toBeGreaterThan(-1);
    expect(mainIndex).toBeGreaterThan(skipIndex);
  });

  it("provides a programmatically focusable main target", () => {
    expect(html).toMatch(
      /<main[\s\S]*id="main-content"[\s\S]*aria-labelledby="console-title"[\s\S]*tabindex="-1"/,
    );
  });
});
