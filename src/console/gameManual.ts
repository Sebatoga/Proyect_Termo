export type GameManualTargets = Readonly<{
  open: HTMLButtonElement;
  dialog: HTMLDialogElement;
  close: HTMLButtonElement;
}>;

export function mountGameManual({ open, dialog, close }: GameManualTargets): void {
  open.addEventListener("click", () => dialog.showModal());
  close.addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => open.focus());
}
