// Unified bilingual 9:16 Payload Trap Short (EN + ES via s.str() & s.lang)

const fullClip = (tpl) => (s) =>
  s.clip(tpl.replace("{lang}", s.lang), { full: true, speed: "fit", at: 0, enter: "none" });

export default {
  hook: fullClip("assets/stick-hook-{lang}.mp4"),
  twist: fullClip("assets/stick-twist-{lang}.mp4"),

  fix(s) {
    s.short.backdrop({ color: s.ui.colors.background, glow: "#14B8A6", gy: s.safe.y + s.safe.h * 0.6, pattern: "dots" });
    s.short.step(1, 2, { label: s.str("step1"), color: "#2DD4BF", at: 0.1 });
    s.short.step(2, 2, { label: s.str("step2"), color: "#2DD4BF", at: "#safe_ui" });

    const [phoneY, phoneH, stickerY] = [s.safe.y + s.safe.h * 0.66, s.safe.h * 0.62, s.safe.y + s.safe.h * 0.19];
    for (const b of [
      { img: "assets/mobile-scanner.png", at: 0.15, stickerAt: "#scan", out: "#overload_ui", key: "scanSticker", size: s.lang === "es" ? 44 : 46, bg: "#14B8A6", fg: "#042F2E" },
      { img: "assets/mobile-overload.png", at: "#overload_ui", stickerAt: "#overload_ui", out: "#safe_ui", key: "overloadSticker", size: 46, bg: "#E11D48", fg: "#FFFFFF" },
      { img: "assets/mobile-safe.png", at: "#safe_ui", stickerAt: "#safe_ui", out: undefined, key: "safeSticker", size: 46, bg: "#14B8A6", fg: "#042F2E" },
    ]) {
      s.image(b.img, { x: s.cx, y: phoneY, h: phoneH, frame: "phone", at: b.at, ...(b.out ? { out: b.out } : {}) });
      s.short.sticker(s.str(b.key), { x: s.cx, y: stickerY, size: b.size, color: b.bg, textColor: b.fg, keyColor: b.fg, rotate: -2, at: b.stickerAt, ...(b.out ? { out: b.out } : {}) });
    }
  },

  cta: fullClip("assets/cta-{lang}.mp4"),
};
