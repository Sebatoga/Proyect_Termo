import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import test from "node:test";

function relativeLuminance(hex) {
  const [red, green, blue] = [1, 3, 5]
    .map((offset) => Number.parseInt(hex.slice(offset, offset + 2), 16) / 255)
    .map((channel) => (
      channel <= 0.04045
        ? channel / 12.92
        : ((channel + 0.055) / 1.055) ** 2.4
    ));
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrast(foreground, background) {
  const [lighter, darker] = [relativeLuminance(foreground), relativeLuminance(background)]
    .sort((left, right) => right - left);
  return (lighter + 0.05) / (darker + 0.05);
}

const TOKEN_PAIRS = [
  ["--text", "--page", 4.5],
  ["--text", "--player", 4.5],
  ["--text", "--technical", 4.5],
  ["--disabled-text", "--disabled-surface", 4.5],
  ["--control-text", "--control-surface", 4.5],
  ["--control-text", "--control-hover", 4.5],
  ["--control-text", "--control-active", 4.5],
  ["--primary-text", "--primary-surface", 4.5],
  ["--primary-text", "--primary-hover", 4.5],
  ["--primary-text", "--primary-active", 4.5],
  ["--danger-text", "--danger-surface", 4.5],
  ["--danger-text", "--danger-hover", 4.5],
  ["--danger-text", "--danger-active", 4.5],
  ["--text", "--notice", 4.5],
  ["--text", "--blocking", 4.5],
  ["--accent", "--player", 4.5],
  ["--accent", "--technical", 4.5],
  ["--success", "--technical", 4.5],
  ["--warning", "--technical", 4.5],
  ["--error", "--technical", 4.5],
  ["--error", "--player", 4.5],
  ["--text", "--input", 4.5],
  ["--border", "--player", 3],
  ["--border", "--technical", 3],
  ["--focus", "--player", 3],
  ["--focus", "--page", 3],
  ["--selection-text", "--selection", 4.5],
  ["--scrollbar", "--page", 3],
];

test("game theme palette keeps the same readable token pairs", () => {
  const css = readFileSync(new URL("../src/console/gameTheme.css", import.meta.url), "utf8");
  const block = css.match(/\.game-theme\s*\{([^}]*)\}/);
  assert.ok(block, "game theme block must exist");
  const palette = Object.fromEntries([...block[1].matchAll(/(--[\w-]+):\s*(#[\da-fA-F]{6})\s*;/g)].map((entry) => [entry[1], entry[2]]));
  for (const [foreground, background, minimum] of [...TOKEN_PAIRS, ["--muted", "--technical", 4.5], ["--muted", "--player", 4.5]]) {
    assert.ok(palette[foreground] && palette[background], `missing ${foreground} or ${background}`);
    assert.ok(contrast(palette[foreground], palette[background]) >= minimum, `${foreground} on ${background}`);
  }
});

test("system palettes supply readable disabled controls and visible edges and focus", () => {
  const theme = readFileSync(new URL("../src/theme.css", import.meta.url), "utf8");
  const css = ["../src/styles.css", "../src/console/diagnostics.css", "../src/console/physicalSimulation.css"]
    .map((path) => readFileSync(new URL(path, import.meta.url), "utf8")).join("\n");
  const rules = [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)].map((match) => ({
    selectors: match[1].split(",").map((selector) => selector.trim()),
    declarations: match[2],
  }));
  const token = (selector, property) => {
    for (const rule of rules) {
      if (!rule.selectors.includes(selector)) continue;
      const value = rule.declarations.match(new RegExp(`(?:^|;)\\s*${property}\\s*:[^;]*var\\((--[\\w-]+)\\)`));
      if (value) return value[1];
    }
    assert.fail(`missing token for ${selector} ${property}`);
  };
  const blocks = [...theme.matchAll(/:root\s*\{([^}]*)\}/g)].map((match) =>
    Object.fromEntries([...match[1].matchAll(/(--[\w-]+):\s*(#[\da-fA-F]{6})\s*;/g)]
      .map((entry) => [entry[1], entry[2]])));
  assert.equal(blocks.length, 2, "light and dark palettes must both be defined");
  for (const palette of blocks) {
    for (const [foregroundSelector, foregroundProperty, backgroundSelector, backgroundProperty, minimum] of [
      [":root", "color", "body", "background", 4.5],
      ["button", "color", "button", "background", 4.5],
      [".skip-link", "color", ".skip-link", "background", 4.5],
      ['.device-status[data-level="valid"]', "color", ".device-panel", "background", 4.5],
      ['.device-status[data-level="awaiting-input"]', "color", ".device-panel", "background", 4.5],
      ['.device-status[data-level="invalid"]', "color", ".device-panel", "background", 4.5],
      ['.device-status[data-level="disconnected"]', "color", ".device-panel", "background", 4.5],
      [".device-panel textarea", "color", ".device-panel textarea", "background", 4.5],
      [":root", "color", ".physical-simulation", "background", 4.5],
      [".physical-simulation input", "color", ".physical-simulation input", "background", 4.5],
      [".physical-simulation #physical-error", "color", ".physical-simulation", "background", 4.5],
      ["#physical-confirm:not(:disabled)", "color", "#physical-confirm:not(:disabled)", "background", 4.5],
      ["#physical-reset:not(:disabled)", "color", "#physical-reset:not(:disabled)", "background", 4.5],
      [":root", "color", ".session-notice", "background", 4.5],
      [":root", "color", '.session-notice[data-level="blocking"]', "background", 4.5],
      ["button:disabled", "color", "button:disabled", "background", 4.5],
      ["button:focus-visible", "outline", "body", "background", 3],
    ]) {
      const foreground = token(foregroundSelector, foregroundProperty);
      const background = token(backgroundSelector, backgroundProperty);
      assert.ok(contrast(palette[foreground], palette[background]) >= minimum, `${foregroundSelector} on ${backgroundSelector}`);
    }
    for (const [foreground, background, minimum] of TOKEN_PAIRS) {
      assert.ok(palette[foreground] && palette[background], `missing ${foreground} or ${background}`);
      assert.ok(contrast(palette[foreground], palette[background]) >= minimum, `${foreground} on ${background}`);
    }
    assert.notEqual(palette[token('.device-status[data-level="valid"]', "color")],
      palette[token('.device-status[data-level="awaiting-input"]', "color")],
      "success and attention statuses must have distinct colors");
    assert.notEqual(palette["--primary-surface"], palette["--warning"],
      "primary action and attention must have distinct colors");
  }
});
