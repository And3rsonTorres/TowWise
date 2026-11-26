// The 10,000 lb Payload Trap (9:16 · English Short)
// Hybrid Recipe A: stick-figure cartoon hook & overload crush -> live explainroo TowWise v3 fix -> bang-motion CTA
import { backdrop } from "./format.js";

export default {
  hook(s) {
    s.clip("assets/stick-hook.mp4", { full: true, speed: "fit", at: 0, enter: "none" });
  },

  twist(s) {
    s.clip("assets/stick-twist.mp4", { full: true, speed: "fit", at: 0, enter: "none" });
  },

  fix(s) {
    backdrop(s, { glow: "#14B8A6", pattern: "dots" });
    s.short.step(1, 2, { label: "TOWWISE V3 FIX", color: "#2DD4BF", at: 0.1 });

    const phoneY = s.safe.y + s.safe.h * 0.66;
    const phoneH = s.safe.h * 0.62;
    const stickerY = s.safe.y + s.safe.h * 0.19;

    // Step 1: Door-Jamb Scanner immediately in mobile phone frame
    s.image("assets/mobile-scanner.png", {
      x: s.cx,
      y: phoneY,
      h: phoneH,
      frame: "phone",
      at: 0.15,
      out: "#overload_ui",
    });
    s.short.sticker("SCAN DOOR STICKER", {
      x: s.cx,
      y: stickerY,
      size: 46,
      color: "#14B8A6",
      textColor: "#042F2E",
      keyColor: "#042F2E",
      rotate: -2,
      at: "#scan",
      out: "#overload_ui",
    });

    // Step 2: Live Overload alert on mobile
    s.image("assets/mobile-overload.png", {
      x: s.cx,
      y: phoneY,
      h: phoneH,
      frame: "phone",
      at: "#overload_ui",
      out: "#safe_ui",
    });
    s.short.sticker("-255 LB OVERLOAD", {
      x: s.cx,
      y: stickerY,
      size: 46,
      color: "#E11D48",
      textColor: "#FFFFFF",
      keyColor: "#FFFFFF",
      rotate: -2,
      at: "#overload_ui",
      out: "#safe_ui",
    });

    // Step 3: Safe 80% green clearance
    s.short.step(2, 2, { label: "80% SAFE MARGIN", color: "#2DD4BF", at: "#safe_ui" });
    s.image("assets/mobile-safe.png", {
      x: s.cx,
      y: phoneY,
      h: phoneH,
      frame: "phone",
      at: "#safe_ui",
    });
    s.short.sticker("SAFE 80% ZONE", {
      x: s.cx,
      y: stickerY,
      size: 46,
      color: "#14B8A6",
      textColor: "#042F2E",
      keyColor: "#042F2E",
      rotate: -2,
      at: "#safe_ui",
    });
  },

  cta(s) {
    s.clip("assets/cta.mp4", { full: true, speed: "fit", at: 0, enter: "none" });
  },
};
