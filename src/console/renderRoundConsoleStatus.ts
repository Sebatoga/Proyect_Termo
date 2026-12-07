import type { RoundConsoleViewModel } from "./createRoundConsoleViewModel";

export interface RoundConsoleStatusTarget {
  textContent: string | null;
  dataset: { confirmationAvailable?: string };
}

export function renderRoundConsoleStatus(
  target: RoundConsoleStatusTarget,
  viewModel: RoundConsoleViewModel,
): void {
  target.textContent = [
    viewModel.status.text,
    viewModel.progress.text,
    viewModel.status.reasonText,
    viewModel.confirmation.text,
  ].join(" ");
  target.dataset.confirmationAvailable = String(viewModel.confirmation.allowed);
}
