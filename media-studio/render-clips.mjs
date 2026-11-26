#!/usr/bin/env node
/**
 * Fast deterministic frame-by-frame Playwright + FFmpeg renderer for TowWise v3
 * bang-motion (16:9 & 9:16) and stick-figure (9:16) visual sub-clips (EN & ES).
 */
import { createRequire } from "module";
import { spawn } from "child_process";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);

function loadPlaywright() {
  try {
    return require("playwright-core");
  } catch {
    const npxRoot = path.join(process.env.HOME || "/home/antigravity", ".npm/_npx");
    for (const d of fs.existsSync(npxRoot) ? fs.readdirSync(npxRoot) : []) {
      const p = path.join(npxRoot, d, "node_modules/playwright-core");
      if (fs.existsSync(p)) return require(p);
    }
    throw new Error("playwright-core not found. Run `npx --yes explainroo doctor --fetch` first.");
  }
}

const { chromium } = loadPlaywright();
const OUT_DIR = process.env.CLIP_OUT_DIR || path.join(__dirname, ".rendered-clips");
const STILL_DIR = path.join(OUT_DIR, "stills");
const FPS = 30;
const SKIP_EXISTING = process.env.SKIP_EXISTING === "1";
fs.mkdirSync(STILL_DIR, { recursive: true });

async function renderClip(browser, { name, htmlFile, query = "", width, height, startSec = 0, endSec, stillTimes = [] }) {
  const outMp4 = path.join(OUT_DIR, `${name}.mp4`);
  if (SKIP_EXISTING && fs.existsSync(outMp4) && fs.statSync(outMp4).size > 50000) return console.log(`Skipping ${name}.mp4`);

  const totalFrames = Math.round((endSec - startSec) * FPS);
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.goto(`file://${path.resolve(__dirname, htmlFile)}?clean=1${query ? `&${query}` : ""}`, { waitUntil: "load" });
  await page.waitForTimeout(80);

  for (const st of stillTimes) {
    await page.evaluate((t) => window.renderAt(t), st);
    await page.screenshot({ path: path.join(STILL_DIR, `${name}-${st.toFixed(1)}s.png`), type: "png" });
  }

  const ff = spawn(
    "ffmpeg",
    ["-y", "-f", "image2pipe", "-vcodec", "mjpeg", "-r", String(FPS), "-i", "-", "-c:v", "libx264", "-preset", "veryfast", "-crf", "19", "-pix_fmt", "yuv420p", "-movflags", "+faststart", outMp4],
    { stdio: ["pipe", "ignore", "pipe"] }
  );
  let ffErr = "";
  ff.stderr.on("data", (d) => { ffErr += d.toString(); });

  const cdp = await ctx.newCDPSession(page);
  for (let i = 0; i < totalFrames; i++) {
    await page.evaluate((sec) => window.renderAt(sec), startSec + i / FPS);
    const { data } = await cdp.send("Page.captureScreenshot", { format: "jpeg", quality: 94 });
    if (!ff.stdin.write(Buffer.from(data, "base64"))) await new Promise((r) => ff.stdin.once("drain", r));
  }

  ff.stdin.end();
  await new Promise((res, rej) => ff.on("close", (c) => (c === 0 ? res() : rej(new Error(`ffmpeg ${c}: ${ffErr.slice(-400)}`)))));
  await ctx.close();
  console.log(`Rendered ${name}.mp4 (${totalFrames} frames @ ${FPS}fps)`);
}

const TEMPLATES = [
  { id: "opener-16x9", htmlFile: "bang-motion/opener-16x9.html", width: 1920, height: 1080, endSec: 7.0, stillTimes: [3.2] },
  { id: "cta-16x9", htmlFile: "bang-motion/cta.html", extraQuery: "aspect=16x9", width: 1920, height: 1080, endSec: 7.0, stillTimes: [3.5] },
  { id: "stick-hook", htmlFile: "stick-figure/payload-trap.html", width: 1080, height: 1920, startSec: 0, endSec: 5.0, stillTimes: [3.2] },
  { id: "stick-twist", htmlFile: "stick-figure/payload-trap.html", width: 1080, height: 1920, startSec: 5.0, endSec: 14.0, stillTimes: [11.2] },
  { id: "cta-9x16", htmlFile: "bang-motion/cta.html", extraQuery: "aspect=9x16", width: 1080, height: 1920, endSec: 6.0, stillTimes: [3.0] },
];

(async () => {
  const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox", "--disable-gpu"] });
  const jobs = TEMPLATES.flatMap((t) =>
    ["en", "es"].map((lang) => ({ ...t, name: `${t.id}-${lang}`, query: t.extraQuery ? `${t.extraQuery}&lang=${lang}` : `lang=${lang}` }))
  );
  for (const job of jobs) await renderClip(browser, job);
  await browser.close();
  console.log("All visual sub-clips & stills complete.");
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
