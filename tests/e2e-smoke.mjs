import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const HTTP_ONLY = process.argv.includes("--http-only");
const PORT = Number(process.env.E2E_PORT || 3099);
const CDP_PORT = Number(process.env.CDP_PORT || 9229);
const BASE = `http://127.0.0.1:${PORT}`;

function findChromeBinary() {
  const candidates = [
    process.env.CHROME_PATH,
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ].filter(Boolean);

  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }

  const pwRoot = "/opt/ms-playwright";
  if (fs.existsSync(pwRoot)) {
    for (const entry of fs.readdirSync(pwRoot).sort().reverse()) {
      const candidate = path.join(pwRoot, entry, "chrome-linux64", "chrome");
      if (fs.existsSync(candidate)) return candidate;
    }
  }
  return null;
}

async function waitForHttp(url, timeoutMs = 20_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await fetch(url);
      if (r.ok || r.status < 500) return;
    } catch {
      /* server still starting */
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

async function waitFor(fn, timeoutMs = 8000, intervalMs = 150, label = "condition") {
  const start = Date.now();
  let lastVal;
  let lastErr;
  while (Date.now() - start < timeoutMs) {
    try {
      lastErr = undefined;
      lastVal = await fn();
      if (lastVal) return lastVal;
    } catch (err) {
      lastErr = err;
    }
    await new Promise((r) => setTimeout(r, intervalMs));
  }
  throw new Error(`Timed out waiting for ${label} (last=${JSON.stringify(lastVal)}${lastErr ? `, err=${lastErr.message}` : ""})`);
}

class CdpClient {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.events = [];
    ws.addEventListener("message", (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      } else if (msg.method) {
        this.events.push(msg);
      }
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async eval(expression) {
    const res = await this.send("Runtime.evaluate", {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (res.exceptionDetails) {
      throw new Error(
        res.exceptionDetails.exception?.description ||
          res.exceptionDetails.text ||
          JSON.stringify(res.exceptionDetails)
      );
    }
    return res.result?.value;
  }
}

let server;
let chrome;
let userDataDir;

function cleanup() {
  for (const proc of [chrome, server]) {
    if (proc && !proc.killed) {
      try {
        process.kill(-proc.pid, "SIGKILL");
      } catch {
        try {
          proc.kill("SIGKILL");
        } catch {
          /* ignore */
        }
      }
    }
  }
  if (userDataDir) {
    fs.rmSync(userDataDir, { recursive: true, force: true });
    userDataDir = null;
  }
}

for (const sig of ["SIGINT", "SIGTERM"]) {
  process.on(sig, () => {
    cleanup();
    process.exit(130);
  });
}

try {
  server = spawn("./node_modules/.bin/next", ["start", "-p", String(PORT), "-H", "127.0.0.1"], {
    stdio: ["ignore", "pipe", "pipe"],
    detached: true,
    env: { ...process.env, NODE_ENV: "production" },
  });

  await waitForHttp(`${BASE}/`);
  console.log("1) Live HTTP security & stability checks...");

  const homeRes = await fetch(`${BASE}/`);
  assert.ok(homeRes.headers.get("content-security-policy")?.includes("frame-ancestors 'none'"));
  assert.equal(homeRes.headers.get("cross-origin-opener-policy"), "same-origin-allow-popups");
  assert.equal(homeRes.headers.get("cross-origin-resource-policy"), "same-origin");
  const homeHtml = await homeRes.text();
  assert.ok(
    homeHtml.includes("https://tow-wise.vercel.app/opengraph-image.png"),
    "Expected og:image metadata to resolve against https://tow-wise.vercel.app"
  );
  const ogRes = await fetch(`${BASE}/opengraph-image.png`);
  assert.equal(ogRes.status, 200);
  assert.equal(ogRes.headers.get("cross-origin-resource-policy"), "cross-origin");
  const robotsRes = await fetch(`${BASE}/robots.txt`);
  assert.equal(robotsRes.status, 200);
  assert.ok((await robotsRes.text()).includes("Sitemap:"));
  const sitemapRes = await fetch(`${BASE}/sitemap.xml`);
  assert.equal(sitemapRes.status, 200);
  assert.ok((await sitemapRes.text()).includes("https://tow-wise.vercel.app"));
  console.log("   ✓ CSP, COOP, CORP headers, og:image URL, /robots.txt & /sitemap.xml verified");

  const getContact = await fetch(`${BASE}/api/contact`);
  assert.equal(getContact.status, 405, `Expected 405 on GET /api/contact, got ${getContact.status}`);
  console.log("   ✓ GET /api/contact -> 405");

  const badJson = await fetch(`${BASE}/api/contact`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-real-ip": "198.51.100.1" },
    body: "{bad-json",
  });
  assert.equal(badJson.status, 400);
  const bigContact = await fetch(`${BASE}/api/contact`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-real-ip": "198.51.100.2" },
    body: JSON.stringify({ Message: "x".repeat(20_000) }),
  });
  assert.equal(bigContact.status, 413);
  console.log("   ✓ POST /api/contact bad JSON -> 400, >16KB -> 413");

  const badYear = await fetch(`${BASE}/api/towing?year=abc`);
  assert.equal(badYear.status, 400, `Expected 400 on ?year=abc, got ${badYear.status}`);
  const emptyModel = await fetch(`${BASE}/api/towing?year=2024&make=Ford&model=`);
  assert.equal(emptyModel.status, 400, `Expected 400 on empty model, got ${emptyModel.status}`);
  console.log("   ✓ GET /api/towing?year=abc & empty model -> 400");

  const cross = await fetch(`${BASE}/api/towing?year=2024&make=Ford&model=F-150`, {
    headers: { Origin: "https://evil.example" },
  });
  assert.equal(cross.status, 403, `Expected 403 on cross-origin, got ${cross.status}`);
  console.log("   ✓ Cross-origin /api/towing -> 403");

  const towing = await fetch(`${BASE}/api/towing?year=2024&make=Ford&model=F-150`);
  assert.equal(towing.status, 200);
  const towingJson = await towing.json();
  assert.ok(Array.isArray(towingJson) && towingJson.length > 0);
  const longTrimName =
    "SuperCrew 4WD 3.5L EcoBoost V6 Max Trailer Tow Package (53C) with 3.55 Electronic Locking Axle Ratio";
  const longTrimRes = await fetch(
    `${BASE}/api/towing?year=2024&make=Ford&model=F-150&trimName=${encodeURIComponent(longTrimName)}`
  );
  assert.equal(longTrimRes.status, 200, `Expected 200 on >60-char trimName, got ${longTrimRes.status}`);
  console.log(`   ✓ GET /api/towing -> 200 (${towingJson.length} match, >60-char trimName accepted)`);

  const vin = await fetch(`${BASE}/api/vin?vin=1FTFW1E84MFA12345`);
  assert.equal(vin.status, 200);
  const badVin = await fetch(`${BASE}/api/vin?vin=${encodeURIComponent("1FTFW1E84!@#12345")}`);
  assert.equal(badVin.status, 400, `Expected 400 on punctuation VIN, got ${badVin.status}`);
  const mustangVinRes = await fetch(`${BASE}/api/vin?vin=1FA6P8CF5H5123456`);
  assert.equal(mustangVinRes.status, 200);
  const mustangVin = await mustangVinRes.json();
  assert.equal(mustangVin.decoded?.model, "Mustang");
  assert.equal(mustangVin.matchedVehicle, null, "Mustang VIN must never match F-150 towing specs");
  console.log("   ✓ GET /api/vin -> 200, invalid VIN -> 400, Mustang VIN never falls back to F-150");

  const badVision = await fetch(`${BASE}/api/vision/tow-package`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-real-ip": "198.51.100.10" },
    body: JSON.stringify({ imageBase64: "a".repeat(200), mimeType: "text/html" }),
  });
  assert.equal(badVision.status, 400);
  assert.equal((await badVision.json()).fallbackToOffline, true);
  console.log("   ✓ POST /api/vision/tow-package bad mimeType -> 400 + fallbackToOffline");

  const visionStatuses = [];
  for (let i = 0; i < 6; i++) {
    const r = await fetch(`${BASE}/api/vision/tow-package`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-real-ip": "198.51.100.11",
        "x-forwarded-for": `203.0.113.${i}`,
      },
      body: JSON.stringify({ imageBase64: "a".repeat(200), mimeType: "image/jpeg" }),
    });
    visionStatuses.push(r.status);
  }
  assert.equal(visionStatuses[5], 429, `Expected 429 on 6th vision call, got ${visionStatuses}`);
  console.log(`   ✓ POST /api/vision/tow-package rate limit resists XFF spoof -> [${visionStatuses.join(", ")}]`);

  if (!HTTP_ONLY) {
    const chromePath = findChromeBinary();
    assert.ok(chromePath, "No Chromium/Chrome binary found (set CHROME_PATH or pass --http-only)");
    console.log(`2) Real Headless Chromium UI, Theme, i18n & CSP checks (${chromePath})...`);

    userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "towwise-e2e-"));
    chrome = spawn(
      chromePath,
      [
        "--headless=new",
        "--no-sandbox",
        "--disable-gpu",
        `--user-data-dir=${userDataDir}`,
        `--remote-debugging-port=${CDP_PORT}`,
        "--window-size=1280,900",
        "about:blank",
      ],
      { stdio: "ignore", detached: true }
    );

    await waitForHttp(`http://127.0.0.1:${CDP_PORT}/json/list`);
    const targets = await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`)).json();
    const pageTarget = targets.find((t) => t.type === "page");
    assert.ok(pageTarget?.webSocketDebuggerUrl, "No CDP page target found");

    const ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
    await new Promise((r) => ws.addEventListener("open", r));
    const cdp = new CdpClient(ws);
    await cdp.send("Page.enable");
    await cdp.send("Runtime.enable");
    await cdp.send("Network.enable");
    await cdp.send("Log.enable");

    await cdp.send("Page.navigate", { url: `${BASE}/` });
    await waitFor(
      () => cdp.eval(`Boolean(document.querySelector('[role="tab"]'))`),
      8000,
      150,
      "initial page hydration"
    );

    const runtimeErrors = () =>
      cdp.events
        .filter((e) => e.method === "Runtime.exceptionThrown")
        .map((e) => e.params.exceptionDetails?.text || "Runtime exception");
    const cspViolations = () =>
      cdp.events
        .filter((e) => e.method === "Log.entryAdded" && /Content Security Policy/i.test(e.params.entry?.text || ""))
        .map((e) => e.params.entry.text);

    assert.equal(runtimeErrors().length, 0, `Runtime exceptions on /: ${runtimeErrors().join("; ")}`);
    assert.equal(cspViolations().length, 0, `CSP violations on /: ${cspViolations().join("; ")}`);

    const loadedScriptsBefore = cdp.events
      .filter((e) => e.method === "Network.requestWillBeSent" && e.params.request.url.includes("/_next/static/chunks/"))
      .map((e) => e.params.request.url);

    const clickedTab = await cdp.eval(`(() => {
      const tabs = [...document.querySelectorAll('[role="tab"]')];
      const instant = tabs.find(t => /quick search/i.test(t.textContent || ''));
      if (!instant) return null;
      instant.click();
      return instant.textContent.trim();
    })()`);
    assert.ok(clickedTab, "Quick Search tab not found");

    await waitFor(
      () =>
        cdp.eval(`(() => {
          const btn = [...document.querySelectorAll('button')].find(b => /Trucks/i.test(b.textContent || ''));
          if (!btn) return false;
          btn.click();
          return document.body.innerText.includes('F-150') && document.body.innerText.includes('trim configuration');
        })()`),
      8000,
      200,
      "lazy-loaded vehicle catalog results"
    );

    const loadedScriptsAfter = cdp.events
      .filter((e) => e.method === "Network.requestWillBeSent" && e.params.request.url.includes("/_next/static/chunks/"))
      .map((e) => e.params.request.url);
    const newChunks = loadedScriptsAfter.filter((u) => !loadedScriptsBefore.includes(u));
    console.log(`   ✓ Quick Search lazy-loaded ${newChunks.length} new chunk(s) and populated F-150 results`);

    await cdp.eval(`(() => {
      window.__twCapturedVision = null;
      const origFetch = window.fetch;
      window.fetch = async (url, init) => {
        if (String(url).includes('/api/vision/tow-package')) {
          window.__twCapturedVision = JSON.parse(init.body);
          return new Response(JSON.stringify({ fallbackToOffline: true }), { status: 503 });
        }
        return origFetch(url, init);
      };
      [...document.querySelectorAll('button')].find(b => b.textContent?.trim() === 'Ford F-150')?.click();
    })()`);

    await waitFor(
      () => cdp.eval(`Boolean([...document.querySelectorAll('button')].find(b => /Scan|Camera|Sticker/i.test(b.textContent || '')))`),
      8000,
      150,
      "F-150 towing table & scan button"
    );

    await cdp.eval(`(() => {
      [...document.querySelectorAll('button')].find(b => /Scan|Camera|Sticker/i.test(b.textContent || ''))?.click();
    })()`);

    await waitFor(
      () => cdp.eval(`Boolean(document.querySelector('input[type="file"]'))`),
      6000,
      150,
      "CameraTowScanner modal file input"
    );

    const visionPayloadCheck = await cdp.eval(`(async () => {
      const fileInput = document.querySelector('input[type="file"]');
      const c = document.createElement('canvas');
      c.width = 3000; c.height = 2000;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, 3000, 2000);
      ctx.fillStyle = '#14b8a6'; ctx.font = 'bold 120px sans-serif';
      ctx.fillText('GVWR 7050 LBS PAYLOAD 1750', 200, 1000);
      const pngBlob = await new Promise(r => c.toBlob(r, 'image/png'));
      const file = new File([pngBlob], 'big-sticker.png', { type: 'image/png' });
      const dt = new DataTransfer();
      dt.items.add(file);
      fileInput.files = dt.files;
      fileInput.dispatchEvent(new Event('change', { bubbles: true }));
      for (let i = 0; i < 40 && !window.__twCapturedVision; i++) await new Promise(r => setTimeout(r, 150));
      const captured = window.__twCapturedVision;
      if (!captured) return { error: 'No upload captured' };
      const img = new Image();
      img.src = captured.imageBase64;
      await img.decode();
      return {
        sentMime: captured.mimeType,
        sentChars: captured.imageBase64.length,
        width: img.naturalWidth,
        height: img.naturalHeight,
      };
    })()`);

    assert.ok(!visionPayloadCheck.error, `Scanner check failed: ${visionPayloadCheck.error}`);
    assert.equal(visionPayloadCheck.sentMime, "image/jpeg");
    assert.ok(
      visionPayloadCheck.width <= 1280 && visionPayloadCheck.height <= 1280,
      `Expected <=1280px, got ${visionPayloadCheck.width}x${visionPayloadCheck.height}`
    );
    console.log(
      `   ✓ CameraTowScanner downscaled 3000x2000 PNG -> ${visionPayloadCheck.width}x${visionPayloadCheck.height} ${visionPayloadCheck.sentMime} (${Math.round(visionPayloadCheck.sentChars / 1024)} KB base64)`
    );

    await cdp.eval(`document.querySelector('button[aria-label="Close"], [role="dialog"] button')?.click()`);
    await waitFor(() => cdp.eval(`!document.querySelector('[role="dialog"]')`), 5000, 100, "scanner modal close");

    // Persistent Compare across vehicle switches
    await cdp.eval(`(() => {
      [...document.querySelectorAll('button')].find(b => /Compare \\(0\\)/i.test(b.textContent || ''))?.click();
    })()`);
    await waitFor(
      () => cdp.eval(`Boolean(document.querySelector('[role="dialog"]')?.innerText.includes('F-150'))`),
      6000,
      150,
      "Compare modal with F-150"
    );
    await cdp.eval(`document.querySelector('[role="dialog"] button[aria-label="Close"], [role="dialog"] button')?.click()`);
    await waitFor(() => cdp.eval(`!document.querySelector('[role="dialog"]')`), 5000, 100, "compare modal close after first vehicle");

    await cdp.eval(`(() => {
      [...document.querySelectorAll('button')].find(b => b.textContent?.trim() === 'Chevy Tahoe')?.click();
    })()`);
    await waitFor(
      () => cdp.eval(`Boolean([...document.querySelectorAll('h2')].some(h => /Tahoe/i.test(h.textContent || '')))`),
      8000,
      150,
      "Chevy Tahoe loaded"
    );
    await cdp.eval(`(() => {
      [...document.querySelectorAll('button')].find(b => /Compare \\(1\\)/i.test(b.textContent || ''))?.click();
    })()`);
    const compareTwo = await waitFor(
      () =>
        cdp.eval(`(() => {
          const dlg = document.querySelector('[role="dialog"]');
          if (!dlg) return false;
          const txt = dlg.innerText;
          return txt.includes('F-150') && txt.includes('Tahoe') ? true : false;
        })()`),
      6000,
      150,
      "Compare modal persisting both F-150 and Tahoe"
    );
    assert.equal(compareTwo, true);
    await cdp.eval(`document.querySelector('[role="dialog"] button[aria-label="Close"], [role="dialog"] button')?.click()`);
    await waitFor(() => cdp.eval(`!document.querySelector('[role="dialog"]')`), 5000, 100, "compare modal close after second vehicle");
    const cmpBtnCount = await cdp.eval(`Boolean([...document.querySelectorAll('button')].find(b => /Compare \\(2\\)/i.test(b.textContent || '')))`);
    assert.equal(cmpBtnCount, true, "Expected Compare (2) button to persist after modal close");
    console.log("   ✓ Persistent Compare drawer retains vehicles across searches (Compare (2))");

    // Recent chip re-click in Vehicle Selector must not get stuck loading
    await cdp.eval(`(() => {
      [...document.querySelectorAll('[role="tab"]')].find(t => /vehicle selector/i.test(t.textContent || ''))?.click();
    })()`);
    await waitFor(
      () => cdp.eval(`Boolean([...document.querySelectorAll('button')].find(b => /\\b20\\d{2}\\s+Ford\\s+F-150/i.test(b.textContent || '')))`),
      6000,
      150,
      "Recent F-150 chip visible in Vehicle Selector"
    );
    await cdp.eval(`(() => {
      [...document.querySelectorAll('button')].find(b => /\\b20\\d{2}\\s+Ford\\s+F-150/i.test(b.textContent || ''))?.click();
    })()`);
    await waitFor(
      () => cdp.eval(`Boolean([...document.querySelectorAll('h2')].some(h => /F-150/i.test(h.textContent || '')))`),
      8000,
      150,
      "F-150 loaded via Recent chip first click"
    );
    await cdp.eval(`(() => {
      [...document.querySelectorAll('button')].find(b => /\\b20\\d{2}\\s+Ford\\s+F-150/i.test(b.textContent || ''))?.click();
    })()`);
    await new Promise((r) => setTimeout(r, 400));
    const recentReclickOk = await cdp.eval(`(() => {
      const hasF150 = [...document.querySelectorAll('h2')].some(h => /F-150/i.test(h.textContent || ''));
      const stuckLoading = [...document.querySelectorAll('[role="status"]')].some(el => /loading/i.test(el.textContent || ''));
      return { hasF150, stuckLoading };
    })()`);
    assert.equal(recentReclickOk.hasF150, true, "Expected F-150 results to remain visible after Recent chip re-click");
    assert.equal(recentReclickOk.stuckLoading, false, "Recent chip re-click must not hang in loading state");
    console.log("   ✓ Recent vehicle chip re-click stays loaded without hanging");

    await cdp.eval(`(() => {
      [...document.querySelectorAll('[role="tab"]')].find(t => /quick search/i.test(t.textContent || ''))?.click();
    })()`);
    await waitFor(
      () => cdp.eval(`Boolean([...document.querySelectorAll('h2')].some(h => /Instant Vehicle Search/i.test(h.textContent || '')))`),
      5000,
      100,
      "return to Quick Search tab"
    );

    const themeCheck = await cdp.eval(`(async () => {
      const darkBg = getComputedStyle(document.querySelector('header')).backgroundColor;
      const toggle = document.querySelector('button[aria-label*="light theme" i], button[aria-label*="dark theme" i]');
      if (!toggle) return { error: 'ThemeSwitcher not found' };
      toggle.click();
      await new Promise(r => setTimeout(r, 250));
      const lightBg = getComputedStyle(document.querySelector('header')).backgroundColor;
      return { darkBg, lightBg };
    })()`);
    assert.ok(!themeCheck.error, themeCheck.error);
    assert.notEqual(themeCheck.darkBg, themeCheck.lightBg, `Expected header bg to change: ${JSON.stringify(themeCheck)}`);
    console.log(`   ✓ ThemeSwitcher verified (${themeCheck.darkBg} -> ${themeCheck.lightBg})`);

    await cdp.eval(`[...document.querySelectorAll('header button')].find(b => b.textContent?.trim() === 'ES')?.click()`);
    const esChecks = await waitFor(
      () =>
        cdp.eval(`(() => {
          const text = document.body.innerText;
          const ok = document.documentElement.lang === 'es'
            && document.querySelector('header')?.innerText.includes('Guías')
            && text.includes('Búsqueda Instantánea')
            && text.includes('Compartir Enlace')
            && text.includes('Asistente Inteligente de Paquete')
            && text.includes('Estudio de Seguridad y Pesos de Remolque');
          return ok ? { lang: document.documentElement.lang } : false;
        })()`),
      6000,
      150,
      "ES full-app + secondary component translation"
    );
    assert.equal(esChecks.lang, "es");
    console.log("   ✓ EN -> ES switched <html lang='es'> and translated Hero, Search, TowingTable, Wizard & TrailerAdvisor");

    // 390x844 mobile viewport overflow check on /
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: 390,
      height: 844,
      deviceScaleFactor: 2,
      mobile: true,
    });
    await new Promise((r) => setTimeout(r, 250));
    const homeMobileOverflow = await cdp.eval(`({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    })`);
    assert.ok(
      homeMobileOverflow.scrollWidth <= homeMobileOverflow.innerWidth,
      `Expected 0px horizontal overflow on / at 390px, got scrollWidth=${homeMobileOverflow.scrollWidth} > innerWidth=${homeMobileOverflow.innerWidth}`
    );
    console.log(`   ✓ Mobile 390px viewport on / has 0px horizontal overflow (${homeMobileOverflow.scrollWidth}px <= ${homeMobileOverflow.innerWidth}px)`);
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: 1280,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false,
    });

    await cdp.send("Page.navigate", { url: `${BASE}/guides` });
    const guidesCheck = await waitFor(
      () =>
        cdp.eval(`(() => {
          if (!document.body) return false;
          window.scrollTo(0, document.body.scrollHeight);
          const srcs = [...document.querySelectorAll('video source')].map(s => s.getAttribute('src') || '');
          const ok = document.documentElement.lang === 'es'
            && document.body.innerText.includes('Guías Interactivas')
            && srcs.some(s => s.includes('-es.mp4'));
          return ok ? { htmlLang: document.documentElement.lang, srcs } : false;
        })()`),
      10_000,
      200,
      "/guides synced -es.mp4 video"
    );
    assert.equal(guidesCheck.htmlLang, "es");

    // Verify .telemetry-stage WCAG AA contrast in Light Mode on /guides
    const stageContrast = await cdp.eval(`(() => {
      const stage = document.querySelector('.telemetry-stage');
      if (!stage) return { error: '.telemetry-stage not found' };
      const parseRgb = (s) => (s.match(/\\d+/g) || []).slice(0, 3).map(Number);
      const lum = ([r, g, b]) => {
        const c = (v) => { const n = v / 255; return n <= 0.03928 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4; };
        return 0.2126 * c(r) + 0.7152 * c(g) + 0.0722 * c(b);
      };
      const ratio = (a, b) => {
        const l1 = lum(a), l2 = lum(b);
        return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
      };
      const stageBg = parseRgb(getComputedStyle(stage).backgroundColor);
      const sampleEl = stage.querySelector('.text-ink, p, span') || stage;
      const sampleFg = parseRgb(getComputedStyle(sampleEl).color);
      return {
        htmlClass: document.documentElement.className,
        stageBg,
        sampleFg,
        ratio: Number(ratio(sampleFg, stageBg).toFixed(2)),
      };
    })()`);
    assert.ok(!stageContrast.error, stageContrast.error);
    assert.ok(
      stageContrast.ratio >= 4.5,
      `Expected .telemetry-stage contrast >= 4.5:1 in Light Mode, got ${stageContrast.ratio}:1 (${JSON.stringify(stageContrast)})`
    );
    console.log(`   ✓ Light Mode .telemetry-stage contrast verified on /guides (${stageContrast.ratio}:1 >= 4.5:1)`);

    // 390x844 mobile viewport overflow check on /guides
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: 390,
      height: 844,
      deviceScaleFactor: 2,
      mobile: true,
    });
    await new Promise((r) => setTimeout(r, 250));
    const guidesMobileOverflow = await cdp.eval(`({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    })`);
    assert.ok(
      guidesMobileOverflow.scrollWidth <= guidesMobileOverflow.innerWidth,
      `Expected 0px horizontal overflow on /guides at 390px, got scrollWidth=${guidesMobileOverflow.scrollWidth} > innerWidth=${guidesMobileOverflow.innerWidth}`
    );
    console.log(`   ✓ Mobile 390px viewport on /guides has 0px horizontal overflow (${guidesMobileOverflow.scrollWidth}px <= ${guidesMobileOverflow.innerWidth}px)`);
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: 1280,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false,
    });

    assert.equal(runtimeErrors().length, 0, `Runtime exceptions: ${runtimeErrors().join("; ")}`);
    assert.equal(cspViolations().length, 0, `CSP violations: ${cspViolations().join("; ")}`);
    console.log("   ✓ /guides loaded in ES with synced -es.mp4 video, 0 runtime exceptions & 0 CSP violations");

    ws.close();
  }

  console.log("\n🎉 All live HTTP + Headless Chromium E2E smoke tests PASSED!");
} finally {
  cleanup();
}
