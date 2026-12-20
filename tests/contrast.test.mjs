import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const css = fs.readFileSync(path.join(root, "app/globals.css"), "utf8");
const twConfig = fs.readFileSync(path.join(root, "tailwind.config.ts"), "utf8");

function relativeLuminance([r, g, b]) {
  const chan = (v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * chan(r) + 0.7152 * chan(g) + 0.0722 * chan(b);
}

function contrastRatio(rgb1, rgb2) {
  const l1 = relativeLuminance(rgb1);
  const l2 = relativeLuminance(rgb2);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function hexToRgb(hex) {
  const clean = hex.replace("#", "").trim();
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function parseRgbTokens(block) {
  const tokens = {};
  for (const m of block.matchAll(/--tw-([a-z-]+):\s*(\d+)\s+(\d+)\s+(\d+)\s*;/g)) {
    tokens[m[1]] = [Number(m[2]), Number(m[3]), Number(m[4])];
  }
  return tokens;
}

// Extract :root (light), .dark, and .telemetry-stage blocks from app/globals.css
const rootMatch = css.match(/:root\s*\{([^}]+)\}/);
const darkMatch = css.match(/\.dark\s*\{([^}]+)\}/);
const stageMatch = css.match(/\.telemetry-stage\s*\{([^}]+)\}/);
assert(rootMatch, "Could not find :root block in app/globals.css");
assert(darkMatch, "Could not find .dark block in app/globals.css");
assert(stageMatch, "Could not find .telemetry-stage block in app/globals.css");
assert(
  /color-scheme:\s*only\s+dark\s*;/.test(stageMatch[1]),
  ".telemetry-stage must declare `color-scheme: only dark;` for Light Mode contrast isolation"
);

const light = parseRgbTokens(rootMatch[1]);
const dark = parseRgbTokens(darkMatch[1]);
const stage = parseRgbTokens(stageMatch[1]);
const stageCanvasHex = stageMatch[1].match(/background-color:\s*(#[0-9A-Fa-f]{6})\s*;/);
assert(stageCanvasHex, ".telemetry-stage must declare an explicit dark background-color");
const stageBg = hexToRgb(stageCanvasHex[1]);

const checks = [
  // Light text (>= 4.5:1)
  ["Light ink on surface", light.ink, light.surface, 4.5],
  ["Light ink-muted on surface-raised", light["ink-muted"], light["surface-raised"], 4.5],
  ["Light ink-subtle on surface", light["ink-subtle"], light.surface, 4.5],
  ["Light ink-subtle on surface-deep", light["ink-subtle"], light["surface-deep"], 4.5],
  ["Light ink-subtle on surface-raised", light["ink-subtle"], light["surface-raised"], 4.5],
  ["Light accent on surface", light.accent, light.surface, 4.5],
  ["Light accent on surface-deep", light.accent, light["surface-deep"], 4.5],
  // Light interactive borders (>= 3.0:1)
  ["Light edge-strong on surface", light["edge-strong"], light.surface, 3.0],
  ["Light edge-strong on surface-deep", light["edge-strong"], light["surface-deep"], 3.0],
  // Dark text (>= 4.5:1)
  ["Dark ink on surface", dark.ink, dark.surface, 4.5],
  ["Dark ink-muted on surface-raised", dark["ink-muted"], dark["surface-raised"], 4.5],
  ["Dark ink-subtle on surface", dark["ink-subtle"], dark.surface, 4.5],
  ["Dark ink-subtle on surface-raised", dark["ink-subtle"], dark["surface-raised"], 4.5],
  ["Dark accent on surface", dark.accent, dark.surface, 4.5],
  ["Dark accent on surface-raised", dark.accent, dark["surface-raised"], 4.5],
  // Dark interactive borders (>= 3.0:1)
  ["Dark edge-strong on surface", dark["edge-strong"], dark.surface, 3.0],
  ["Dark edge-strong on surface-deep", dark["edge-strong"], dark["surface-deep"], 3.0],
  ["Dark edge-strong on surface-raised", dark["edge-strong"], dark["surface-raised"], 3.0],
  // .telemetry-stage isolated dark canvas (must stay WCAG AA even in Light Mode)
  ["Telemetry stage ink on stage bg", stage.ink, stageBg, 4.5],
  ["Telemetry stage ink-muted on stage bg", stage["ink-muted"], stageBg, 4.5],
  ["Telemetry stage ink-subtle on stage bg", stage["ink-subtle"], stageBg, 4.5],
  ["Telemetry stage ink-subtle on stage surface-raised", stage["ink-subtle"], stage["surface-raised"], 4.5],
  ["Telemetry stage accent on stage bg", stage.accent, stageBg, 4.5],
  ["Telemetry stage edge-strong on stage bg", stage["edge-strong"], stageBg, 3.0],
];

for (const [label, c1, c2, minRatio] of checks) {
  assert(c1 && c2, `Missing CSS token for check: ${label}`);
  const r = contrastRatio(c1, c2);
  assert(r >= minRatio, `${label} failed WCAG contrast: ${r.toFixed(2)}:1 < ${minRatio}:1`);
}

// Verify HeroUI theme color pairs in tailwind.config.ts
function extractThemeColorPair(themeName, colorName) {
  const themeBlock = twConfig.match(new RegExp(`${themeName}:\\s*\\{[\\s\\S]*?colors:\\s*\\{([\\s\\S]*?)\\n\\s{10}\\},`));
  assert(themeBlock, `Missing ${themeName} HeroUI theme block in tailwind.config.ts`);
  const pair = themeBlock[1].match(
    new RegExp(`${colorName}:\\s*\\{[\\s\\S]*?DEFAULT:\\s*"(#[0-9A-Fa-f]{6})"[\\s\\S]*?foreground:\\s*"(#[0-9A-Fa-f]{6})"`)
  );
  assert(pair, `Missing ${themeName}.${colorName} DEFAULT/foreground in tailwind.config.ts`);
  return [hexToRgb(pair[1]), hexToRgb(pair[2])];
}

for (const [theme, key] of [
  ["light", "primary"],
  ["light", "warning"],
  ["light", "danger"],
  ["light", "success"],
  ["dark", "primary"],
  ["dark", "warning"],
]) {
  const [bg, fg] = extractThemeColorPair(theme, key);
  const r = contrastRatio(fg, bg);
  assert(r >= 4.5, `HeroUI ${theme}.${key} foreground/DEFAULT failed WCAG AA: ${r.toFixed(2)}:1 < 4.5:1`);
}

// Verify prefers-contrast and forced-colors rules exist
assert(css.includes("@media (prefers-contrast: more)"), "Missing @media (prefers-contrast: more) in app/globals.css");
assert(css.includes("@media (forced-colors: active)"), "Missing @media (forced-colors: active) in app/globals.css");

console.log(`✓ contrast.test.mjs: all ${checks.length + 6} WCAG AA contrast checks passed!`);
