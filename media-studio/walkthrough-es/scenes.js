// Guía Completa de TowWise v3 (16:9 · Español)
// Hybrid Recipe B: bang-motion opener & CTA + explainroo Rough.js diagram & live TowWise v3 captures

export default {
  opener(s) {
    s.clip("assets/opener.mp4", { full: true, speed: "fit", at: 0, enter: "none" });
  },

  problem(s) {
    const u = s.ui;
    u.backdrop("#0B1120");
    u.headline("Misma camioneta. *5,000 lb* de diferencia.", s.W / 2, 118, {
      size: 64,
      weight: 800,
      italic: false,
      at: 0.1,
    });

    const leftX = 480;
    const rightX = 1440;
    const cardY = 550;

    s.box("Versión Base\nEje Estándar", {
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
      u.pill("7,700 lb Remolque Máx.", leftX, cardY + 215, "yellow", { size: 30 });
    });

    s.box("Paquete Max Tow\nEje 3.73 + Carga Pesada", {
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
      u.pill("13,500 lb Remolque Máx.", rightX, cardY + 215, "accent", { size: 30 });
    });

    s.arrow([leftX + 295, cardY], [rightX - 295, cardY], {
      label: "+5,800 lb",
      color: "#2DD4BF",
      labelColor: "#2DD4BF",
      fontSize: 34,
      at: "#gap",
    });

    u.toast("La etiqueta de la puerta y códigos RPO confirman tu capacidad", {
      at: "#sticker",
      tone: "accent",
      size: 30,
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

    u.headline("Búsqueda y *Asistente de Paquetes*", s.W / 2, 92, {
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

    u.toast("Modelos 2000–2026 · Decodificador VIN 100% Offline", {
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

    u.toast("Mínimo Seguro Garantizado: 7,700 lb → Hasta 13,500 lb", {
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

    u.headline("Escáner de *Etiquetas de 3 Niveles*", s.W / 2, 92, {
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

    u.toast("Etiqueta de Puerta · Códigos RPO · Enganche y Conector 7 Pines", {
      at: "#modes",
      out: "#offline",
      tone: "accent",
      size: 30,
    });

    u.toast("Diccionario Offline Instantáneo: Ford · GM · Ram · Toyota", {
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

    u.headline("*Regla 80%*, WDH y Guías Offline", s.W / 2, 92, {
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

    u.toast("Regla 80% · Peso de Lengua 10%–15% · Margen de Carga Útil", {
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

    u.toast("Barras de Distribución WDH · Restauración de Eje Delantero", {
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
    u.toast("4 Guías Interactivas sin Conexión + Videos Bilingües", {
      at: "#hub",
      out: "#end",
      tone: "accent",
      size: 30,
    });
    s.clip("assets/cta.mp4", { full: true, speed: "fit", at: "#end", enter: "none" });
  },
};
