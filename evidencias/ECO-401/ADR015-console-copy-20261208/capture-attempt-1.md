# Capture attempt 1 — rejected evidence

The files named `before-*-390-*.png`, `before-*-1440-*.png` and
`before-*-1920-*.png` from the first capture attempt are preserved but **must not
be used as before/after evidence**. The attempt applied viewport emulation before
navigating; the measured page viewport remained 1440 × 900 at DPR 1 for all
captures, even where the filenames said 390 or 1920. The script's manifest was
removed because it incorrectly represented those filenames as verified viewport
sizes.

The capture procedure is being corrected to navigate first, apply and measure the
viewport after each navigation, and only then save the baseline. This is a capture
pipeline defect, not a finding about the product.
