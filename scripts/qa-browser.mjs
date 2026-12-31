/*
 * Optional browser QA helper. It connects to Chrome's loopback DevTools port.
 * Example:
 *   Chrome --headless=new --remote-debugging-port=9222 --user-data-dir=/tmp/ja-qa about:blank
 *   node scripts/qa-browser.mjs screenshot desktop "#home" /tmp/hero.png
 *   node scripts/qa-browser.mjs eval "document.title"
 *   node scripts/qa-browser.mjs full mobile /tmp/mobile-full.png
 */
import { readFile, writeFile } from "node:fs/promises";

const PORT = Number(process.env.CDP_PORT || 9222);
const BASE = process.env.PREVIEW_URL || "http://127.0.0.1:4173/";
const mode = process.argv[2] || "eval";
const profileArg = process.argv[3] || "desktop";

const targets = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
const target = targets.find((item) => item.type === "page");
if (!target) throw new Error("No Chrome page target found. Is Chrome running with --remote-debugging-port?");

const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.addEventListener("open", resolve, { once: true });
  socket.addEventListener("error", reject, { once: true });
});

let nextId = 0;
const pending = new Map();
const eventWaiters = new Map();
socket.addEventListener("message", (event) => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) {
    const { resolve, reject } = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) reject(new Error(message.error.message));
    else resolve(message.result);
    return;
  }
  const waiters = eventWaiters.get(message.method);
  if (waiters && waiters.length) waiters.shift()(message.params);
});

function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++nextId;
    pending.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });
}
function waitForEvent(method) {
  return new Promise((resolve) => {
    if (!eventWaiters.has(method)) eventWaiters.set(method, []);
    eventWaiters.get(method).push(resolve);
  });
}
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function evaluate(expression) {
  const result = await send("Runtime.evaluate", {
    expression,
    awaitPromise: true,
    returnByValue: true,
    userGesture: true
  });
  if (result.exceptionDetails) {
    throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text || "Evaluation failed");
  }
  return result.result?.value;
}

async function setProfile(profile) {
  const mobile = profile.startsWith("mobile");
  const mobileWidth = profile.startsWith("mobile") ? (Number(profile.slice(6)) || 390) : 390;
  await send("Emulation.setDeviceMetricsOverride", mobile
    ? { width: mobileWidth, height: 844, deviceScaleFactor: 1, mobile: true, screenWidth: mobileWidth, screenHeight: 844 }
    : { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false, screenWidth: 1440, screenHeight: 1000 });
  await send("Emulation.setTouchEmulationEnabled", { enabled: mobile });
}

async function load(profile) {
  await setProfile(profile);
  const loaded = waitForEvent("Page.loadEventFired");
  await send("Page.navigate", { url: BASE });
  await loaded;
  await sleep(2000);
}

async function screenshot(path, { fullPage = false } = {}) {
  let params = { format: "png", fromSurface: true, captureBeyondViewport: fullPage };
  if (fullPage) {
    const metrics = await send("Page.getLayoutMetrics");
    const size = metrics.cssContentSize;
    params.clip = { x: 0, y: 0, width: size.width, height: size.height, scale: 1 };
  }
  const shot = await send("Page.captureScreenshot", params);
  await writeFile(path, Buffer.from(shot.data, "base64"));
  return path;
}

await send("Page.enable");
await send("Runtime.enable");
await send("Emulation.setScrollbarsHidden", { hidden: true }).catch(() => {});

if (mode === "eval") {
  // "eval" always runs against a freshly loaded page unless QA_NO_LOAD=1.
  if (!process.env.QA_NO_LOAD) await load(profileArg === "desktop" ? "desktop" : profileArg);
  console.log(JSON.stringify(await evaluate(process.argv[4] || process.argv[3] || "document.title"), null, 2));
} else if (mode === "screenshot") {
  await load(profileArg);
  const selector = process.argv[4];
  if (selector && selector !== "top") {
    await evaluate(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el) return false; const y = el.getBoundingClientRect().top + window.scrollY - 76; window.scrollTo({ top: Math.max(0, y), left: 0, behavior: "instant" }); return true; })()`);
    await sleep(1250);
  }
  const out = process.argv[5] || `/tmp/qa-${profileArg}.png`;
  await screenshot(out);
  console.log(out);
} else if (mode === "full") {
  await load(profileArg);
  const out = process.argv[4] || `/tmp/qa-${profileArg}-full.png`;
  await screenshot(out, { fullPage: true });
  console.log(out);
} else if (mode === "mobileopen") {
  await load("mobile");
  await evaluate(`document.querySelector('#menuToggle').click()`);
  await sleep(250);
  const out = process.argv[4] || "/tmp/qa-mobile-menu.png";
  await screenshot(out);
  console.log(JSON.stringify({ out, open: await evaluate("document.querySelector('#mobileMenu').open") }));
} else if (mode === "click") {
  // Click one selector after load, wait for an animation, then screenshot the same page.
  await load(profileArg);
  const selector = process.argv[4];
  const clicked = await evaluate(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el) return false; el.click(); return true; })()`);
  await sleep(1200);
  const out = process.argv[5] || "/tmp/qa-click.png";
  await screenshot(out);
  console.log(JSON.stringify({ out, clicked }));
} else if (mode === "layout") {
  // Resize without reloading and report horizontal overflow + key layout metrics.
  await load("desktop");
  const results = [];
  for (const [width, height, mobile] of [[320, 720, true], [360, 780, true], [390, 844, true], [768, 1024, true], [1024, 900, false], [1440, 1000, false], [1920, 1080, false]]) {
    await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile, screenWidth: width, screenHeight: height });
    await sleep(350);
    results.push(await evaluate(`(() => ({
      width: innerWidth,
      overflow: document.documentElement.scrollWidth - innerWidth,
      headerH: Math.round(document.querySelector('#siteHeader').getBoundingClientRect().height),
      heroH: Math.round(document.querySelector('#home').offsetHeight),
      sections: [...document.querySelectorAll('main > section')].map(s => [s.id, document.documentElement.scrollHeight ? Math.round(s.getBoundingClientRect().width) : 0])
    }))()`));
  }
  console.log(JSON.stringify(results, null, 2));
} else if (mode === "axe") {
  // Run axe-core against the freshly loaded page:
  //   node scripts/qa-browser.mjs axe desktop ./axe.min.js
  await load(profileArg);
  const axePath = process.argv[4] || "/tmp/axe.min.js";
  if (process.argv[5] === "open") {
    await evaluate("document.querySelector('#menuToggle').click()");
    await sleep(850);
  }
  const axeSource = await readFile(axePath, "utf8");
  const injected = await send("Runtime.evaluate", { expression: axeSource, returnByValue: true });
  if (injected.exceptionDetails) throw new Error(injected.exceptionDetails.exception?.description || "Could not load axe-core");
  const report = await evaluate(`axe.run(document, { resultTypes: ["violations", "incomplete"] }).then(r => ({
    violations: r.violations.map(v => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.slice(0, 6).map(n => ({ target: n.target, summary: n.failureSummary, html: n.html.slice(0, 220) })) })),
    incomplete: r.incomplete.map(v => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.slice(0, 25).map(n => ({ target: n.target, summary: (n.failureSummary || "").slice(0, 500), html: n.html.slice(0, 220) })) }))
  }))`);
  console.log(JSON.stringify(report, null, 2));
} else {
  throw new Error(`Unknown mode: ${mode}`);
}

socket.close();
