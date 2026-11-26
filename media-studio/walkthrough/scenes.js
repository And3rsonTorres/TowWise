// Unified bilingual 16:9 TowWise v3 Walkthrough (EN + ES via s.str() & s.lang)

const BG = "#0B1120";
const URL = "towwise.vercel.app";
const headline = (u, s, key, y = 92, size = 54) => u.headline(s.str(key), s.W / 2, y, { size, weight: 800, italic: false, at: 0.1 });
const toast = (u, s, key, at, out, size = 30) => u.toast(s.str(key), { at, ...(out ? { out } : {}), tone: "accent", size });
const shot = (s, src, at, out, opts = {}) => s.image(src, { x: s.W / 2, y: 590, w: 1320, frame: "browser", url: URL, at, ...(out ? { out } : {}), ...opts });

export default {
  opener(s) {
    s.clip(`assets/opener-${s.lang}.mp4`, { full: true, speed: "fit", at: 0, enter: "none" });
  },

  problem(s) {
    const u = s.ui;
    const isEs = s.lang === "es";
    u.backdrop(BG);
    headline(u, s, "problemHeadline", 118, isEs ? 64 : 68);
    const [leftX, rightX, cardY] = [480, 1440, 550];
    for (const k of [
      { key: "baseCard", pill: "basePill", x: leftX, fill: "#0F172A", stroke: "#475569", at: "#compare", tone: "yellow" },
      { key: "maxCard", pill: "maxPill", x: rightX, fill: "#0D2429", stroke: "#14B8A6", at: "#gap", tone: "accent" },
    ]) {
      s.box(s.str(k.key), { x: k.x, y: cardY, w: 560, h: 340, fill: k.fill, stroke: k.stroke, color: "#F8FAFC", fontSize: 38, at: k.at });
      u.pop(k.at, k.x, cardY + 215, () => u.pill(s.str(k.pill), k.x, cardY + 215, k.tone, { size: isEs ? 30 : 32 }));
    }
    s.arrow([leftX + 295, cardY], [rightX - 295, cardY], { label: s.str("gapArrow"), color: "#2DD4BF", labelColor: "#2DD4BF", fontSize: 34, at: "#gap" });
    toast(u, s, "problemToast", "#sticker", undefined, isEs ? 30 : 32);
  },

  wizard(s) {
    const u = s.ui;
    u.backdrop(BG);
    s.camera([
      { at: 0, x: s.W / 2, y: s.H / 2, zoom: 1.0 },
      { at: "#wizard", x: s.W / 2, y: 550, zoom: 1.04, dur: 0.9 },
      { at: "#safe", x: s.W / 2, y: 565, zoom: 1.05, dur: 0.9 },
    ]);
    headline(u, s, "wizardHeadline");
    shot(s, "assets/home.png", 0.2, "#wizard");
    toast(u, s, "wizardToast1", "#home", "#wizard");
    shot(s, "assets/wizard.png", "#wizard", undefined, { url: `${URL}/?year=2024&make=Ford&model=F-150` });
    toast(u, s, "wizardToast2", "#safe");
    u.cursor([
      { at: 0.8, x: 1280, y: 760 },
      { at: "#home", x: 960, y: 520, click: true },
      { at: "#wizard", x: 640, y: 460, click: true },
      { at: "#safe", x: 740, y: 660 },
    ]);
  },

  scanner(s) {
    const u = s.ui;
    u.backdrop(BG);
    s.camera([
      { at: 0, x: s.W / 2, y: s.H / 2, zoom: 1.0 },
      { at: "#modes", x: s.W / 2, y: 550, zoom: 1.04, dur: 0.9 },
      { at: "#offline", x: s.W / 2, y: 565, zoom: 1.05, dur: 0.9 },
    ]);
    headline(u, s, "scannerHeadline");
    shot(s, "assets/scanner.png", 0.15);
    toast(u, s, "scannerToast1", "#modes", "#offline");
    toast(u, s, "scannerToast2", "#offline");
    u.cursor([
      { at: 0.7, x: 1300, y: 780 },
      { at: "#scan", x: 820, y: 460, click: true },
      { at: "#modes", x: 960, y: 460 },
      { at: "#offline", x: 860, y: 670, click: true },
    ]);
  },

  safety_wdh(s) {
    const u = s.ui;
    u.backdrop(BG);
    s.camera([
      { at: 0, x: s.W / 2, y: s.H / 2, zoom: 1.0 },
      { at: "#wdh", x: s.W / 2, y: 555, zoom: 1.04, dur: 0.9 },
      { at: "#guide", x: s.W / 2, y: 540, zoom: 1.02, dur: 0.8 },
    ]);
    headline(u, s, "safetyHeadline");
    shot(s, "assets/advisor.png", 0.15, "#wdh");
    toast(u, s, "safetyToast1", "#eighty", "#wdh");
    shot(s, "assets/wdh.png", "#wdh", "#guide");
    toast(u, s, "safetyToast2", "#wdh", "#guide");
    shot(s, "assets/wdh-guide.png", "#guide");
    u.cursor([
      { at: 0.8, x: 640, y: 680 },
      { at: "#eighty", x: 760, y: 540 },
      { at: "#wdh", x: 1120, y: 740, click: true },
      { at: "#guide", x: 980, y: 520, click: true },
    ]);
  },

  cta(s) {
    const u = s.ui;
    u.backdrop(BG);
    shot(s, "assets/guides.png", 0, "#end", { y: 560, w: 1360, url: `${URL}/guides`, kenburns: true });
    toast(u, s, "ctaToast", "#hub", "#end");
    s.clip(`assets/cta-${s.lang}.mp4`, { full: true, speed: "fit", at: "#end", enter: "none" });
  },
};
