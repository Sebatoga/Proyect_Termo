import { createHostAdapter } from "../../src/infrastructure/host-adapter/hostAdapter.mjs";
import { createRoundHostIntegration as composeRoundHostIntegration } from "../../src/application/round-session/roundHostIntegration.mjs";

// Composition root for the Node harness: wires the infrastructure host adapter
// into the application integration through its port.
export function createRoundHostIntegration(lifecycleOptions) {
  return composeRoundHostIntegration(lifecycleOptions, createHostAdapter());
}
