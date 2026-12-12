import { spawn, spawnSync } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";


const evidenceDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(evidenceDir, "../../..");
const screenshotPath = process.env.ECOGRID_BROWSER_SMOKE_SCREENSHOT
  ? path.resolve(root, process.env.ECOGRID_BROWSER_SMOKE_SCREENSHOT)
  : path.join(evidenceDir, "product-browser-smoke.png");
const url = "http://127.0.0.1:4173/";
const marker = "<title>EcoGrid | Consola local</title>";
const children = new Set();
const REMOVED_SECTION_TITLES = Object.freeze([
  "Diagnósticos opcionales para desarrollo",
  "Guía de la prueba técnica",
  "Prueba técnica local opcional",
  "Observación técnica simulada opcional",
]);

function start(command, args, options = {}) {
  const child = spawn(command, args, {
    detached: true,
    stdio: ["ignore", "pipe", "pipe"],
    ...options,
  });
  children.add(child);
  child.once("exit", () => children.delete(child));
  return child;
}

function killGroup(child, signal) {
  if (child && child.exitCode === null && child.signalCode === null) {
    try {
      process.kill(-child.pid, signal);
    } catch (error) {
      if (error.code !== "ESRCH") throw error;
    }
  }
}

function waitForExit(child, timeoutMs) {
  if (!child || child.exitCode !== null || child.signalCode !== null) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      child.off("exit", onExit);
      reject(new Error(`Process ${child.pid} did not exit within ${timeoutMs} ms`));
    }, timeoutMs);
    const onExit = () => {
      clearTimeout(timer);
      resolve();
    };
    child.once("exit", onExit);
  });
}

async function stop(child) {
  if (!child || child.exitCode !== null || child.signalCode !== null) return;
  killGroup(child, "SIGTERM");
  try {
    await waitForExit(child, 3_000);
  } catch {
    killGroup(child, "SIGKILL");
    await waitForExit(child, 2_000);
  }
}

function chromeCommand() {
  const requested = process.env.ECOGRID_CHROME_BIN;
  if (requested) {
    const result = spawnSync(requested, ["--version"], { encoding: "utf8" });
    if (result.status === 0) return { command: requested, version: result.stdout.trim() };
    throw new Error(`Requested Chrome executable failed: ${requested}`);
  }
  for (const command of ["google-chrome", "chromium", "chromium-browser"]) {
    const result = spawnSync(command, ["--version"], { encoding: "utf8" });
    if (result.status === 0) return { command, version: result.stdout.trim() };
  }
  throw new Error("No installed Chrome or Chromium executable was found");
}

async function waitForProduct(server) {
  let output = "";
  server.stdout.setEncoding("utf8");
  server.stderr.setEncoding("utf8");
  server.stdout.on("data", (chunk) => (output += chunk));
  server.stderr.on("data", (chunk) => (output += chunk));
  const deadline = Date.now() + 15_000;

  while (Date.now() < deadline) {
    if (server.exitCode !== null || server.signalCode !== null) {
      throw new Error(`Vite exited before readiness: ${output.trim()}`);
    }
    try {
      const response = await fetch(url);
      const body = await response.text();
      if (server.exitCode !== null || server.signalCode !== null) {
        throw new Error("Vite exited during the product ownership check");
      }
      if (response.status === 200 && body.includes(marker)) return;
      throw new Error(`Product marker check failed: status=${response.status} marker=${body.includes(marker)}`);
    } catch (error) {
      if (!(error instanceof TypeError)) throw error;
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(`Product readiness timed out: ${output.trim()}`);
}

async function debuggerUrl(chrome) {
  let pending = "";
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Chrome DevTools endpoint timed out")), 10_000);
    chrome.stderr.setEncoding("utf8");
    chrome.stderr.on("data", (chunk) => {
      pending += chunk;
      const match = pending.match(/DevTools listening on (ws:\/\/\S+)/);
      if (match) {
        clearTimeout(timer);
        resolve(match[1]);
      }
    });
    chrome.once("exit", (code) => {
      clearTimeout(timer);
      reject(new Error(`Chrome exited before verification with code ${code}`));
    });
  });
}

async function connect(webSocketUrl) {
  const socket = new WebSocket(webSocketUrl);
  const pending = new Map();
  const listeners = new Set();
  let id = 0;
  await new Promise((resolve, reject) => {
    socket.addEventListener("open", resolve, { once: true });
    socket.addEventListener("error", reject, { once: true });
  });
  socket.addEventListener("message", ({ data }) => {
    const message = JSON.parse(data);
    if (message.id && pending.has(message.id)) {
      const promise = pending.get(message.id);
      pending.delete(message.id);
      message.error ? promise.reject(new Error(message.error.message)) : promise.resolve(message.result);
    } else {
      for (const listener of listeners) listener(message);
    }
  });
  return {
    close: () => socket.close(),
    onEvent: (listener) => listeners.add(listener),
    send(method, params = {}, sessionId) {
      const messageId = ++id;
      socket.send(JSON.stringify({ id: messageId, method, params, ...(sessionId ? { sessionId } : {}) }));
      return new Promise((resolve, reject) => pending.set(messageId, { resolve, reject }));
    },
  };
}

function pngDimensions(buffer) {
  if (buffer.length < 24 || buffer.toString("ascii", 1, 4) !== "PNG") return null;
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

async function run() {
  await mkdir(evidenceDir, { recursive: true });
  await mkdir(path.dirname(screenshotPath), { recursive: true });
  const browser = chromeCommand();
  const build = spawnSync("npm", ["run", "build"], { cwd: root, encoding: "utf8" });
  if (build.status !== 0) {
    throw new Error(`Production build failed before browser smoke: ${build.stdout}\n${build.stderr}`);
  }
  const server = start("npm", ["run", "preview", "--", "--host", "127.0.0.1", "--port", "4173", "--strictPort"], { cwd: root });
  let chrome;
  let cdp;
  let primaryError;

  try {
    await waitForProduct(server);
    chrome = start(browser.command, [
      "--headless=new", "--window-size=800,450", "--force-device-scale-factor=1",
      "--hide-scrollbars", "--remote-debugging-port=0", "about:blank",
    ]);
    cdp = await connect(await debuggerUrl(chrome));
    const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await cdp.send("Target.attachToTarget", { targetId, flatten: true });
    const errors = [];
    cdp.onEvent((message) => {
      if (message.sessionId !== sessionId) return;
      if (message.method === "Runtime.exceptionThrown") errors.push(message.params);
      if (message.method === "Runtime.consoleAPICalled" && message.params.type === "error") errors.push(message.params);
      if (message.method === "Log.entryAdded" && message.params.entry.level === "error" && message.params.entry.source === "javascript") errors.push(message.params);
    });
    await Promise.all([
      cdp.send("Page.enable", {}, sessionId), cdp.send("Runtime.enable", {}, sessionId),
      cdp.send("Log.enable", {}, sessionId),
      cdp.send("Emulation.setDeviceMetricsOverride", { width: 800, height: 450, deviceScaleFactor: 1, mobile: false }, sessionId),
    ]);
    await cdp.send("Page.navigate", { url }, sessionId);

    let observed;
    const deadline = Date.now() + 5_000;
    while (!observed?.ready && Date.now() < deadline) {
      try {
        const evaluation = await cdp.send("Runtime.evaluate", {
          expression: `(() => { const text = document.body?.innerText ?? ''; const removedTitles = ${JSON.stringify(REMOVED_SECTION_TITLES)}; return { ready: document.readyState === 'complete' && Boolean(document.querySelector('#physical-simulation')) && document.querySelector('#console-title')?.textContent === 'EcoGrid: Ciudad al Límite', shell: text.includes('EcoGrid: Ciudad al Límite'), removedSectionsAbsent: removedTitles.every((title) => !text.includes(title)), devicePanel: Boolean(document.querySelector('#device-panel details.device-advanced')) }; })()`,
          returnByValue: true,
        }, sessionId);
        observed = evaluation.result.value;
      } catch {
        // Navigation can briefly replace the execution context.
      }
      if (!observed?.ready) await new Promise((resolve) => setTimeout(resolve, 100));
    }
    const interaction = (await cdp.send("Runtime.evaluate", {
      expression: `(() => {
        const deviceLines = document.querySelector('#device-lines');
        const processDevice = document.querySelector('#process-device-lines');
        const disconnectDevice = document.querySelector('#disconnect-device');
        const resetDevice = document.querySelector('#reset-device-reading');
        const deviceAdvanced = document.querySelector('details.device-advanced');
        const skipLink = document.querySelector('.skip-link');
        const mainContent = document.querySelector('#main-content');
        skipLink?.focus();
        const skipRect = skipLink?.getBoundingClientRect();
        const skipVisibleOnFocus = document.activeElement === skipLink
          && (skipRect?.width ?? 0) > 0
          && (skipRect?.height ?? 0) > 0
          && (skipRect?.top ?? -1) >= 0
          && (skipRect?.left ?? -1) >= 0
          && (skipRect?.right ?? Infinity) <= window.innerWidth;
        skipLink?.click();
        const skipNavigation = skipVisibleOnFocus
          && location.hash === '#main-content'
          && document.activeElement === mainContent;
        const deviceAdvancedInitiallyClosed = deviceAdvanced instanceof HTMLDetailsElement && !deviceAdvanced.open;
        if (deviceAdvanced) deviceAdvanced.open = true;
        const nominalDeviceLines = [
          {
            type: 'hello', protocolVersion: 1, sequence: 0, uptimeMs: 0,
            calibrationVersion: 'smoke-v1', status: 'valid', capabilities: ['inputs', 'output'],
          },
          {
            type: 'inputs', protocolVersion: 1, sequence: 1, uptimeMs: 100,
            calibrationVersion: 'smoke-v1', status: 'valid',
            values: {
              lightProxy: { value: 0.72, status: 'valid' },
              temperature: { value: 24.5, status: 'valid' },
              hydroSetpoint: { value: 0.4, status: 'valid' },
              batteryMode: { value: 'idle', status: 'valid' },
              loadPriority: { value: 'balanced', status: 'valid' },
              confirm: { value: true, status: 'valid' },
            },
          },
        ].map((line) => JSON.stringify(line)).join(String.fromCharCode(10));
        document.querySelector('#round-start')?.click();
        deviceLines.value = nominalDeviceLines;
        processDevice?.click();
        const deviceValid = document.querySelector('#device-status')?.dataset.level === 'valid'
          && document.querySelectorAll('#device-values dd').length === 6
          && document.querySelector('#device-values [data-field="temperature"]')?.textContent === '24.5'
          && document.querySelectorAll('#physical-history li[data-source="pasted-lines"]').length === 1
          && document.querySelectorAll('#physical-history li').length === 1
          && document.querySelector('#physical-confirm')?.disabled === true
          && disconnectDevice?.disabled === false
          && resetDevice?.disabled === false;
        resetDevice?.click();
        const outOfRangeLines = nominalDeviceLines.split(String.fromCharCode(10))
          .map((line) => {
            const message = JSON.parse(line);
            if (message.type === 'inputs') message.values.hydroSetpoint.value = 1.1;
            return JSON.stringify(message);
          })
          .join(String.fromCharCode(10));
        deviceLines.value = outOfRangeLines;
        processDevice?.click();
        const devicePhysicalRangeRejected = document.querySelector('#device-status')?.dataset.level === 'valid'
          && document.querySelectorAll('#physical-history li').length === 0
          && document.querySelector('#physical-source')?.textContent?.includes('INPUT_RANGE_INVALID');
        resetDevice?.click();
        const calibrationMarkup = '<svg onload="window.__transportMarkupExecuted=true"></svg>';
        const markupLines = nominalDeviceLines.split(String.fromCharCode(10))
          .map((line) => {
            const message = JSON.parse(line);
            message.calibrationVersion = calibrationMarkup;
            return JSON.stringify(message);
          })
          .join(String.fromCharCode(10));
        deviceLines.value = markupLines;
        processDevice?.click();
        const summaryTarget = document.querySelector('#device-summary');
        const deviceMarkupLiteral = document.querySelector('#device-status')?.dataset.level === 'valid'
          && summaryTarget?.textContent?.includes(calibrationMarkup) === true
          && summaryTarget?.childElementCount === 0
          && document.querySelector('#device-summary svg') === null
          && window.__transportMarkupExecuted !== true;
        resetDevice?.click();
        const issueMarkup = '<svg onload="window.__transportIssueMarkupExecuted=true"></svg>';
        deviceLines.value = JSON.stringify({
          type: 'error',
          protocolVersion: 1,
          sequence: 0,
          uptimeMs: 0,
          calibrationVersion: 'untrusted-error-v1',
          status: 'invalid',
          code: 'DEVICE_FAULT',
          detail: issueMarkup,
        });
        processDevice?.click();
        const issueTarget = document.querySelector('#device-issue');
        const issueAnnouncementTarget = document.querySelector('#device-announcement');
        const deviceIssueMarkupLiteral = document.querySelector('#device-status')?.dataset.level === 'invalid'
          && issueTarget?.textContent === 'Motivo: DEVICE_FAULT: ' + issueMarkup
          && issueTarget?.childElementCount === 0
          && document.querySelector('#device-issue svg') === null
          && window.__transportIssueMarkupExecuted !== true;
        const deviceIssueAnnouncementMarkupLiteral = issueAnnouncementTarget?.textContent
            === 'Snapshot inválido. La última línea fue rechazada; los seis valores quedan vacíos hasta una entrada válida. Motivo: DEVICE_FAULT: '
              + issueMarkup
          && issueAnnouncementTarget?.childElementCount === 0
          && document.querySelector('#device-announcement svg') === null
          && window.__transportIssueMarkupExecuted !== true;
        resetDevice?.click();
        deviceLines.value = '{not json';
        processDevice?.click();
        const deviceInvalid = document.querySelector('#device-status')?.dataset.level === 'invalid'
          && document.querySelector('#device-issue')?.textContent?.includes('MALFORMED_JSON')
          && [...document.querySelectorAll('#device-values dd')].length === 6
          && [...document.querySelectorAll('#device-values dd')].every((row) => row.textContent === 'sin valor');
        const recoveryMessage = JSON.parse(nominalDeviceLines.split(String.fromCharCode(10))[1]);
        recoveryMessage.sequence = 2;
        recoveryMessage.uptimeMs = 200;
        deviceLines.value = JSON.stringify(recoveryMessage);
        processDevice?.click();
        const deviceRecoveredWithoutReset = document.querySelector('#device-status')?.dataset.level === 'valid'
          && document.querySelector('#device-issue')?.hidden === true
          && document.querySelector('#device-values [data-field="temperature"]')?.textContent === '24.5';
        resetDevice?.click();
        const deviceReset = document.querySelector('#device-status')?.dataset.level === 'empty'
          && document.querySelector('#device-values')?.children.length === 0
          && document.querySelectorAll('#physical-history li').length === 0
          && disconnectDevice?.disabled === true;
        const deviceResetClearsInput = deviceLines?.value === ''
          && document.activeElement === deviceLines
          && deviceLines.matches(':focus-visible')
          && getComputedStyle(deviceLines).outlineStyle !== 'none'
          && getComputedStyle(deviceLines).outlineWidth !== '0px';
        deviceLines.value = JSON.stringify({
          type: 'hello',
          protocolVersion: 1,
          sequence: 0,
          uptimeMs: 0,
          calibrationVersion: 'smoke-v1',
          status: 'valid',
          capabilities: ['inputs', 'output'],
        });
        processDevice?.click();
        const deviceAwaitingInput = document.querySelector('#device-status')?.dataset.level === 'awaiting-input'
          && document.querySelector('#device-status')?.textContent === 'Saludo aceptado; entradas pendientes'
          && document.querySelector('#device-issue')?.hidden === true
          && [...document.querySelectorAll('#device-values dd')].length === 6
          && [...document.querySelectorAll('#device-values dd')].every((row) => row.textContent === 'sin valor');
        resetDevice?.click();
        const deviceHelloResetClean = document.querySelector('#device-status')?.dataset.level === 'empty'
          && deviceLines?.value === ''
          && document.activeElement === deviceLines;
        deviceLines.value = nominalDeviceLines;
        processDevice?.click();
        disconnectDevice?.click();
        const deviceDisconnected = document.querySelector('#device-status')?.dataset.level === 'disconnected'
          && document.querySelector('#device-issue')?.textContent?.includes('DISCONNECTED')
          && [...document.querySelectorAll('#device-values dd')].length === 6
          && [...document.querySelectorAll('#device-values dd')].every((row) => row.textContent === 'sin valor');
        const deviceResetAfterDisconnect = resetDevice?.disabled === false;
        resetDevice?.click();
        const devicePanelRect = document.querySelector('#device-panel')?.getBoundingClientRect();
        const deviceControlRects = [deviceLines, processDevice, disconnectDevice, resetDevice].map((control) => control?.getBoundingClientRect());
        const deviceGeometry = (devicePanelRect?.width ?? 0) > 0 && (devicePanelRect?.height ?? 0) > 0
          && (devicePanelRect?.left ?? -1) >= 0 && (devicePanelRect?.right ?? Infinity) <= window.innerWidth
          && deviceControlRects.every((rect) => (rect?.width ?? 0) > 0
            && (rect?.height ?? 0) > 0 && (rect?.left ?? -1) >= 0 && (rect?.right ?? Infinity) <= window.innerWidth)
          && deviceControlRects.every((rect, index) => deviceControlRects.slice(index + 1)
            .every((other) => !rect || !other || rect.right <= other.left || other.right <= rect.left || rect.bottom <= other.top || other.bottom <= rect.top));
        return {
          skipNavigation,
          deviceAdvancedInitiallyClosed,
          deviceValid,
          devicePhysicalRangeRejected,
          deviceMarkupLiteral,
          deviceIssueMarkupLiteral,
          deviceIssueAnnouncementMarkupLiteral,
          deviceInvalid,
          deviceRecoveredWithoutReset,
          deviceReset,
          deviceResetClearsInput,
          deviceAwaitingInput,
          deviceHelloResetClean,
          deviceDisconnected,
          deviceResetAfterDisconnect,
          deviceGeometry,
        };
      })()`,
      returnByValue: true,
    }, sessionId)).result.value;
    await new Promise((resolve) => setTimeout(resolve, 300));
    const capture = await cdp.send("Page.captureScreenshot", { format: "png" }, sessionId);
    const screenshot = Buffer.from(capture.data, "base64");
    const dimensions = pngDimensions(screenshot);
    const responsiveExpression = `(() => {
      const deviceAdvanced = document.querySelector('details.device-advanced');
      if (deviceAdvanced) deviceAdvanced.open = true;
      const devicePanel = document.querySelector('#device-panel')?.getBoundingClientRect();
      const hostSimulation = document.querySelector('#physical-source')?.getBoundingClientRect();
      const deviceInput = document.querySelector('#device-lines')?.getBoundingClientRect();
      const deviceActions = document.querySelector('.device-actions')?.getBoundingClientRect();
      const serialButtons = [...document.querySelectorAll('#connect-serial, #disconnect-serial')].map((element) => element.getBoundingClientRect());
      const deviceActionButtons = [...document.querySelectorAll('#process-device-lines, #disconnect-device, #reset-device-reading')].map((element) => element.getBoundingClientRect());
      const contained = (rect) => (rect?.width ?? 0) > 0 && (rect?.height ?? 0) > 0
        && rect.left >= 0 && rect.right <= window.innerWidth;
      const interactive = [...serialButtons, ...deviceActionButtons];
      const separate = interactive.every((rect, index) => interactive.slice(index + 1)
        .every((other) => !rect || !other || rect.right <= other.left || other.right <= rect.left
          || rect.bottom <= other.top || other.bottom <= rect.top));
      return {
        width: window.innerWidth,
        noOverflow: document.documentElement.scrollWidth <= window.innerWidth,
        devicePanelVisible: contained(devicePanel) && contained(deviceInput) && contained(deviceActions)
          && serialButtons.length === 2 && serialButtons.every(contained)
          && deviceActionButtons.length === 3 && deviceActionButtons.every(contained) && separate,
        hostSimulationVisible: contained(hostSimulation)
          && [...document.querySelectorAll('#physical-history li')].every((row) => contained(row.getBoundingClientRect())),
      };
    })()`;
    await cdp.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true }, sessionId);
    await new Promise((resolve) => setTimeout(resolve, 100));
    const mobile = (await cdp.send("Runtime.evaluate", {
      expression: responsiveExpression,
      returnByValue: true,
    }, sessionId)).result.value;
    await cdp.send("Emulation.setDeviceMetricsOverride", { width: 320, height: 844, deviceScaleFactor: 1, mobile: true }, sessionId);
    await new Promise((resolve) => setTimeout(resolve, 100));
    const narrow = (await cdp.send("Runtime.evaluate", {
      expression: responsiveExpression,
      returnByValue: true,
    }, sessionId)).result.value;
    const responsivePass = (result, expectedWidth) => result.width === expectedWidth
      && result.noOverflow && result.devicePanelVisible && result.hostSimulationVisible;
    const deviceChecks = ["skipNavigation", "deviceAdvancedInitiallyClosed", "deviceValid", "devicePhysicalRangeRejected", "deviceMarkupLiteral", "deviceIssueMarkupLiteral", "deviceIssueAnnouncementMarkupLiteral", "deviceInvalid", "deviceRecoveredWithoutReset", "deviceReset", "deviceResetClearsInput", "deviceAwaitingInput", "deviceHelloResetClean", "deviceDisconnected", "deviceResetAfterDisconnect", "deviceGeometry"];
    const passed = observed?.ready && observed.shell && observed.removedSectionsAbsent && observed.devicePanel
      && deviceChecks.every((key) => interaction?.[key] === true)
      && responsivePass(mobile, 390) && responsivePass(narrow, 320)
      && errors.length === 0 && screenshot.length > 0 && dimensions?.width === 800 && dimensions?.height === 450;
    if (!passed) {
      console.log(`PRODUCT_BROWSER_SMOKE=FAIL javascript_errors=${errors.length}`);
      throw new Error(`Browser assertions failed: ${JSON.stringify({ observed, interaction, mobile, narrow, errors: errors.length, screenshotBytes: screenshot.length, dimensions })}`);
    }
    await writeFile(screenshotPath, screenshot);
    console.log(`CHROME_VERSION=${browser.version}`);
    console.log(`PRODUCT_BROWSER_SMOKE=PASS marker=true shell=true removed_dev_sections=absent skip_navigation=focus-visible-target-main device_panel=advanced-details-collapsed-then-opened device_snapshot=hello-awaiting-input-valid-invalid-recovered-without-reset-disconnected-reset-buffer-cleared-focus-returned physical_host_bridge=valid-primary-round-out-of-range-rejected-manual-form-locked-provisional calibration_markup=rendered-as-text-no-elements-or-event-execution error_detail_markup=issue-and-live-announcement-rendered-as-text-no-elements-or-event-execution device_geometry=contained-no-overlap reflow=390px-and-320px-contained-no-overflow screenshot=${dimensions.width}x${dimensions.height} screenshot_bytes=${screenshot.length} javascript_errors=${errors.length}`);
  } catch (error) {
    primaryError = error;
  } finally {
    cdp?.close();
    const cleanup = await Promise.allSettled([stop(chrome), stop(server)]);
    const cleanupFailure = cleanup.find((result) => result.status === "rejected");
    if (cleanupFailure) primaryError = new Error(`Cleanup failed: ${cleanupFailure.reason}`);
  }
  if (primaryError) throw primaryError;
}

for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) {
  process.once(signal, () => void Promise.allSettled([...children].map(stop)).finally(() => process.exit(1)));
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
