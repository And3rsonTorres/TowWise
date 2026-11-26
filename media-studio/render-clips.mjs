#!/usr/bin/env node
/**
 * Fast deterministic frame-by-frame Playwright + FFmpeg renderer for TowWise v3
 * bang-motion (16:9 & 9:16) and stick-figure (9:16) visual sub-clips (EN & ES).
 * Uses high-quality JPEG frame piping (-vcodec mjpeg, q=94) for ~8x faster rendering
 * while producing clean yuv420p 30fps H.264 MP4s.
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
    if (fs.existsSync(npxRoot)) {
      for (const d of fs.readdirSync(npxRoot)) {
        const candidate = path.join(npxRoot, d, "node_modules/playwright-core");
        if (fs.existsSync(candidate)) return require(candidate);
      }
    }
    throw new Error("playwright-core not found. Run `npx --yes explainroo doctor --fetch` first.");
  }
}

const { chromium } = loadPlaywright();

const OUT_DIR = process.env.CLIP_OUT_DIR || path.join(__dirname, ".rendered-clips");
const STILL_DIR = path.join(OUT_DIR, "stills");
fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(STILL_DIR, { recursive: true });

const FPS = 30;
const SKIP_EXISTING = process.env.SKIP_EXISTING === "1";

async function renderClip(browser, job) {
  const { name, htmlFile, query = "", width, height, startSec = 0, endSec, stillTimes = [] } = job;
  const outMp4 = path.join(OUT_DIR, `${name}.mp4`);
  if (SKIP_EXISTING && fs.existsSync(outMp4) && fs.statSync(outMp4).size > 50000) {
    console.log(`Skipping existing ${name}.mp4`);
    return;
  }

  const totalFrames = Math.round((endSec - startSec) * FPS);
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const url = `file://${path.resolve(__dirname, htmlFile)}?clean=1${query ? `&${query}` : ""}`;
  await page.goto(url, { waitUntil: "load" });
  await page.waitForTimeout(80);

  for (const st of stillTimes) {
    await page.evaluate((t) => window.renderAt(t), st);
    await page.screenshot({
      path: path.join(STILL_DIR, `${name}-${st.toFixed(1)}s.png`),
      type: "png",
    });
  }

  const ff = spawn(
    "ffmpeg",
    [
      "-y",
      "-f", "image2pipe",
      "-vcodec", "mjpeg",
      "-r", String(FPS),
      "-i", "-",
      "-c:v", "libx264",
      "-preset", "veryfast",
      "-crf", "19",
      "-pix_fmt", "yuv420p",
      "-movflags", "+faststart",
      outMp4,
    ],
    { stdio: ["pipe", "ignore", "pipe"] }
  );

  let ffErr = "";
  ff.stderr.on("data", (d) => { ffErr += d.toString(); });

  const cdp = await ctx.newCDPSession(page);
  for (let i = 0; i < totalFrames; i++) {
    const t = startSec + i / FPS;
    await page.evaluate((sec) => window.renderAt(sec), t);
    const { data } = await cdp.send("Page.captureScreenshot", {
      format: "jpeg",
      quality: 94,
    });
    const buf = Buffer.from(data, "base64");
    if (!ff.stdin.write(buf)) {
      await new Promise((res) => ff.stdin.once("drain", res));
    }
  }

  ff.stdin.end();
  await new Promise((res, rej) => {
    ff.on("close", (code) => (code === 0 ? res() : rej(new Error(`ffmpeg exited ${code}: ${ffErr.slice(-400)}`))));
  });
  await ctx.close();
  console.log(`Rendered ${name}.mp4 (${totalFrames} frames @ ${FPS}fps)`);
}

async function main() {
  const browser = await chromium.launch({
    executablePath: "/usr/bin/google-chrome",
    args: ["--no-sandbox", "--disable-gpu"],
  });

  const jobs = [
    { name: "opener-16x9-en", htmlFile: "bang-motion/opener-16x9.html", query: "lang=en", width: 1920, height: 1080, startSec: 0, endSec: 7.0, stillTimes: [3.2] },
    { name: "opener-16x9-es", htmlFile: "bang-motion/opener-16x9.html", query: "lang=es", width: 1920, height: 1080, startSec: 0, endSec: 7.0, stillTimes: [3.2] },
    { name: "cta-16x9-en", htmlFile: "bang-motion/cta-16x9.html", query: "lang=en", width: 1920, height: 1080, startSec: 0, endSec: 7.0, stillTimes: [3.5] },
    { name: "cta-16x9-es", htmlFile: "bang-motion/cta-16x9.html", query: "lang=es", width: 1920, height: 1080, startSec: 0, endSec: 7.0, stillTimes: [3.5] },
    { name: "stick-hook-en", htmlFile: "stick-figure/payload-trap.html", query: "lang=en", width: 1080, height: 1920, startSec: 0, endSec: 5.0, stillTimes: [3.2] },
    { name: "stick-twist-en", htmlFile: "stick-figure/payload-trap.html", query: "lang=en", width: 1080, height: 1920, startSec: 5.0, endSec: 14.0, stillTimes: [11.2] },
    { name: "stick-hook-es", htmlFile: "stick-figure/payload-trap.html", query: "lang=es", width: 1080, height: 1920, startSec: 0, endSec: 5.0, stillTimes: [3.2] },
    { name: "stick-twist-es", htmlFile: "stick-figure/payload-trap.html", query: "lang=es", width: 1080, height: 1920, startSec: 5.0, endSec: 14.0, stillTimes: [11.2] },
    { name: "cta-9x16-en", htmlFile: "bang-motion/cta-9x16.html", query: "lang=en", width: 1080, height: 1920, startSec: 0, endSec: 6.0, stillTimes: [3.0] },
    { name: "cta-9x16-es", htmlFile: "bang-motion/cta-9x16.html", query: "lang=es", width: 1080, height: 1920, startSec: 0, endSec: 6.0, stillTimes: [3.0] },
  ];

  for (const job of jobs) {
    await renderClip(browser, job);
  }

  await browser.close();
  console.log("All visual sub-clips & stills complete.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
