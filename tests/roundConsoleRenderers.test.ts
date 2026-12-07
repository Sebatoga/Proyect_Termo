import { describe, expect, it } from "vitest";

import { createRoundConsoleViewModel } from "../src/console/createRoundConsoleViewModel";
import { renderProvisionalRoundGuide } from "../src/console/renderProvisionalRoundGuide";
import { renderRoundConsoleStatus } from "../src/console/renderRoundConsoleStatus";
import { renderSessionNotice } from "../src/console/renderSessionNotice";
import { activeSnapshot } from "./roundConsoleFixtures";

describe("round console renderers", () => {
  it("renders operational status without duplicating the round guide", () => {
    const dataset: { confirmationAvailable?: string } = {};
    const target = { textContent: null, dataset, innerHTML: "untouched" };
    const viewModel = createRoundConsoleViewModel(activeSnapshot({
      status: "ready",
      confirmationAllowed: true,
    }));

    renderRoundConsoleStatus(target, viewModel);

    expect(target.textContent).toContain("ronda 2 de 6");
    expect(target.textContent).not.toContain("Temperatura alta");
    expect(target.textContent).not.toContain("Pregunta guía:");
    expect(target.textContent).toContain(viewModel.status.reasonCode);
    expect(target.textContent).toContain("Confirmación disponible: sí");
    expect(target.dataset.confirmationAvailable).toBe("true");
    expect(target.innerHTML).toBe("untouched");
  });

  it("renders the provisional round guide in dedicated semantic targets", () => {
    const dataset: { eventKey?: string } = {};
    const container = { hidden: true, dataset };
    const title = { textContent: null };
    const question = { textContent: null };

    renderProvisionalRoundGuide(
      { container, title, question },
      createRoundConsoleViewModel(activeSnapshot()),
    );

    expect(container.hidden).toBe(false);
    expect(container.dataset.eventKey).toBe("high-temperature");
    expect(title.textContent).toBe("Temperatura alta");
    expect(question.textContent).toBe(
      "¿Cómo cambia la estrategia cuando el panel trabaja más caliente?",
    );
  });

  it("hides and clears the guide when no active round is available", () => {
    const dataset: { eventKey?: string } = { eventKey: "stale" };
    const container = { hidden: false, dataset };
    const title = { textContent: "stale" };
    const question = { textContent: "stale" };

    renderProvisionalRoundGuide(
      { container, title, question },
      createRoundConsoleViewModel(null),
    );

    expect(container.hidden).toBe(true);
    expect(container.dataset.eventKey).toBeUndefined();
    expect(title.textContent).toBe("");
    expect(question.textContent).toBe("");
  });

  it("renders and clears session notices without relying on color", () => {
    const dataset: { level?: string } = {};
    const container = { hidden: true, dataset };
    const label = { textContent: null };
    const title = { textContent: null };
    const message = { textContent: null };
    const targets = { container, label, title, message };

    renderSessionNotice(
      targets,
      createRoundConsoleViewModel(activeSnapshot({ reasonCode: "MALFORMED_JSON" })),
    );
    expect(container.hidden).toBe(false);
    expect(container.dataset.level).toBe("attention");
    expect(label.textContent).toBe("Atención");
    expect(title.textContent).toBe("Entrada rechazada o pendiente");
    expect(message.textContent).toContain("antes de confirmar");

    renderSessionNotice(
      targets,
      createRoundConsoleViewModel(activeSnapshot({
        status: "ready",
        reasonCode: "SNAPSHOT_READY",
        confirmationAllowed: true,
      })),
    );
    expect(container.hidden).toBe(true);
    expect(container.dataset.level).toBeUndefined();
    expect(label.textContent).toBe("");
    expect(title.textContent).toBe("");
    expect(message.textContent).toBe("");
  });

  it("renders untrusted-looking bounded text literally through textContent", () => {
    const target = { textContent: null, dataset: {}, innerHTML: "untouched" };
    renderRoundConsoleStatus(target, createRoundConsoleViewModel(activeSnapshot({ reasonCode: "<img src=x>" })));
    expect(target.textContent).toContain("<img src=x>");
    expect(target.innerHTML).toBe("untouched");
  });
});
