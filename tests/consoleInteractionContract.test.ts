import { describe, expect, it } from "vitest";

describe("console interaction markup", () => {
  const html = import.meta.glob<string>("../index.html", {
    eager: true,
    query: "?raw",
    import: "default",
  })["../index.html"];

  it("shows no development or technical-test sections to players", () => {
    for (const title of ["Diagnósticos opcionales para desarrollo", "Guía de la prueba técnica", "Prueba técnica local opcional", "Observación técnica simulada opcional"]) {
      expect(html).not.toContain(title);
    }
    expect(html).not.toContain('id="game-container"');
  });

  it("puts the USB connection in a game card next to the manual backup", () => {
    expect(html).toMatch(/<section id="device-panel" class="manual-controls[^"]*"[\s\S]*Módulo físico[\s\S]*<section id="manual-controls"/);
  });

  it.each([
    "connect-serial",
    "disconnect-serial",
    "process-device-lines",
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
