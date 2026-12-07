import type { RoundConsoleViewModel } from "./createRoundConsoleViewModel";

export interface SessionNoticeTargets {
  readonly container: { hidden: boolean | string; dataset: { level?: string } };
  readonly label: { textContent: string | null };
  readonly title: { textContent: string | null };
  readonly message: { textContent: string | null };
}

export function renderSessionNotice(
  targets: SessionNoticeTargets,
  viewModel: RoundConsoleViewModel,
): void {
  const notice = viewModel.notice;
  targets.container.hidden = notice === null;
  targets.label.textContent = notice?.label ?? "";
  targets.title.textContent = notice?.title ?? "";
  targets.message.textContent = notice?.message ?? "";
  if (notice === null) {
    delete targets.container.dataset.level;
  } else {
    targets.container.dataset.level = notice.level;
  }
}
