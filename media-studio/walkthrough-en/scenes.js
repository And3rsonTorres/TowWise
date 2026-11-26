// TowWise v3 Complete Walkthrough (16:9 · English)
// Hybrid Recipe B: bang-motion opener & CTA + explainroo Rough.js diagram & live TowWise v3 captures

export default {
  opener(s) {
    s.clip("assets/opener.mp4", { full: true, speed: "fit", at: 0, enter: "none" });
  },

  problem(s) {
    const u = s.ui;
    u.backdrop("#0B1120");
    u.headline("Same truck. *5,000 lb* difference.", s.W / 2, 118, {
      size: 68,
      weight: 800,
      italic: false,
      at: 0.1,
    });

    const leftX = 480;
    const rightX = 1440;
    const cardY = 550;

    s.box("Base Trim\nStandard Axle", {
      x: leftX,
      y: cardY,
      w: 560,
      h: 340,
      fill: "#0F172A",
      stroke: "#475569",
      color: "#F8FAFC",
      fontSize: 38,
      at: "#compare",
    });
    u.pop("#compare", leftX, cardY + 215, () => {
      u.pill("7,700 lbs Max Tow", leftX, cardY + 215, "yellow", { size: 32 });
    });

    s.box("Max Tow Package\n3.73 Axle + Heavy Payload", {
      x: rightX,
      y: cardY,
      w: 560,
      h: 340,
      fill: "#0D2429",
      stroke: "#14B8A6",
      color: "#F8FAFC",
      fontSize: 38,
      at: "#gap",
    });
    u.pop("#gap", rightX, cardY + 215, () => {
      u.pill("13,500 lbs Max Tow", rightX, cardY + 215, "accent", { size: 32 });
    });

    s.arrow([leftX + 295, cardY], [rightX - 295, cardY], {
      label: "+5,800 lbs",
      color: "#2DD4BF",
      labelColor: "#2DD4BF",
      fontSize: 34,
      at: "#gap",
    });

    u.toast("Door-jamb payload & RPO codes verify your exact build", {
      at: "#sticker",
      tone: "accent",
      size: 32,
    });
  },

  wizard(s) {
    const u = s.ui;
    u.backdrop("#0B1120");
    s.camera([
      { at: 0, x: s.W / 2, y: s.H / 2, zoom: 1.0 },
      { at: "#wizard", x: s.W / 2, y: 550, zoom: 1.04, dur: 0.9 },
      { at: "#safe", x: s.W / 2, y: 565, zoom: 1.05, dur: 0.9 },
    ]);

    u.headline("Lookup & *Adaptive Tow Wizard*", s.W / 2, 92, {
      size: 54,
      weight: 800,
      italic: false,
      at: 0.1,
    });

    s.image("assets/home.png", {
      x: s.W / 2,
      y: 590,
      w: 1320,
      frame: "browser",
      url: "towwise.vercel.app",
      at: 0.2,
      out: "#wizard",
    });

    u.toast("2000–2026 Models · 100% Offline NHTSA VIN Decode", {
      at: "#home",
      out: "#wizard",
      tone: "accent",
      size: 30,
    });

    s.image("assets/wizard.png", {
      x: s.W / 2,
      y: 590,
      w: 1320,
      frame: "browser",
      url: "towwise.vercel.app/?year=2024&make=Ford&model=F-150",
      at: "#wizard",
    });

    u.toast("Guaranteed Conservative Safe Minimum: 7,700 lbs → Up to 13,500 lbs", {
      at: "#safe",
      tone: "accent",
      size: 30,
    });

    u.cursor([
      { at: 0.8, x: 1280, y: 760 },
      { at: "#home", x: 960, y: 520, click: true },
      { at: "#wizard", x: 640, y: 460, click: true },
      { at: "#safe", x: 740, y: 660 },
    ]);
  },

  scanner(s) {
    const u = s.ui;
    u.backdrop("#0B1120");
    s.camera([
      { at: 0, x: s.W / 2, y: s.H / 2, zoom: 1.0 },
      { at: "#modes", x: s.W / 2, y: 550, zoom: 1.04, dur: 0.9 },
      { at: "#offline", x: s.W / 2, y: 565, zoom: 1.05, dur: 0.9 },
    ]);

    u.headline("*3-Tier* Camera Sticker Scanner", s.W / 2, 92, {
      size: 54,
      weight: 800,
      italic: false,
      at: 0.1,
    });

    s.image("assets/scanner.png", {
      x: s.W / 2,
      y: 590,
      w: 1320,
      frame: "browser",
      url: "towwise.vercel.app",
      at: 0.15,
    });

    u.toast("Door-Jamb Payload · Glovebox RPO Codes · Rear Hitch & 7-Pin", {
      at: "#modes",
      out: "#offline",
      tone: "accent",
      size: 30,
    });

    u.toast("Instant 100% Offline Ford · GM · Ram · Toyota Code Dictionary", {
      at: "#offline",
      tone: "accent",
      size: 30,
    });

    u.cursor([
      { at: 0.7, x: 1300, y: 780 },
      { at: "#scan", x: 820, y: 460, click: true },
      { at: "#modes", x: 960, y: 460 },
      { at: "#offline", x: 860, y: 670, click: true },
    ]);
  },

  safety_wdh(s) {
    const u = s.ui;
    u.backdrop("#0B1120");
    s.camera([
      { at: 0, x: s.W / 2, y: s.H / 2, zoom: 1.0 },
      { at: "#wdh", x: s.W / 2, y: 555, zoom: 1.04, dur: 0.9 },
      { at: "#guide", x: s.W / 2, y: 540, zoom: 1.02, dur: 0.8 },
    ]);

    u.headline("*80% Safety*, WDH & Offline Guides", s.W / 2, 92, {
      size: 54,
      weight: 800,
      italic: false,
      at: 0.1,
    });

    s.image("assets/advisor.png", {
      x: s.W / 2,
      y: 590,
      w: 1320,
      frame: "browser",
      url: "towwise.vercel.app",
      at: 0.15,
      out: "#wdh",
    });

    u.toast("80% Rule · 10%–15% Tongue Weight · Live Payload Headroom", {
      at: "#eighty",
      out: "#wdh",
      tone: "accent",
      size: 30,
    });

    s.image("assets/wdh.png", {
      x: s.W / 2,
      y: 590,
      w: 1320,
      frame: "browser",
      url: "towwise.vercel.app",
      at: "#wdh",
      out: "#guide",
    });

    u.toast("WDH Trunnion Bars · FALR Front Axle Load Restoration", {
      at: "#wdh",
      out: "#guide",
      tone: "accent",
      size: 30,
    });

    s.image("assets/wdh-guide.png", {
      x: s.W / 2,
      y: 590,
      w: 1320,
      frame: "browser",
      url: "towwise.vercel.app",
      at: "#guide",
    });

    u.cursor([
      { at: 0.8, x: 640, y: 680 },
      { at: "#eighty", x: 760, y: 540 },
      { at: "#wdh", x: 1120, y: 740, click: true },
      { at: "#guide", x: 980, y: 520, click: true },
    ]);
  },

  cta(s) {
    const u = s.ui;
    u.backdrop("#0B1120");
    s.image("assets/guides.png", {
      x: s.W / 2,
      y: 560,
      w: 1360,
      frame: "browser",
      url: "towwise.vercel.app/guides",
      at: 0,
      out: "#end",
      kenburns: true,
    });
    u.toast("4 Offline Interactive Field Guides + Bilingual Walkthroughs", {
      at: "#hub",
      out: "#end",
      tone: "accent",
      size: 30,
    });
    s.clip("assets/cta.mp4", { full: true, speed: "fit", at: "#end", enter: "none" });
  },
};
