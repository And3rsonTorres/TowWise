// Shared deterministic motion primitives & TowWise SVG emblem for bang-motion & stick-figure clips
window.TowMotion = {
  params: new URLSearchParams(location.search),
  clamp: (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v)),
  lerp: (a, b, t) => a + (b - a) * t,
  easeOut3: (t) => 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3),
  easeOut4: (t) => 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 4),
  easeInOut3: (t) => {
    const x = Math.max(0, Math.min(1, t));
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  },
  easeOutBack: (t) => {
    const x = Math.max(0, Math.min(1, t));
    const c1 = 1.70158;
    return 1 + (c1 + 1) * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  },
  emblemSvg: (size, { detailed = false } = {}) => `
    <svg viewBox="0 0 512 512" width="${size}" height="${size}" fill="none">
      <defs>
        <linearGradient id="bgG" x1="0" y1="0" x2="512" y2="512" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#13223b"/><stop offset="100%" stop-color="#070c17"/>
        </linearGradient>
        <linearGradient id="arcG" x1="92" y1="364" x2="420" y2="148" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#0d9488"/>${detailed ? '<stop offset="55%" stop-color="#14b8a6"/>' : ""}<stop offset="100%" stop-color="#2dd4bf"/>
        </linearGradient>
      </defs>
      <rect width="512" height="512" rx="112" fill="url(#bgG)" stroke="#1e293b" stroke-width="${detailed ? 5 : 6}"/>
      <path d="M 122 356 A 164 164 0 1 1 390 356" stroke="#1e293b" stroke-width="26" stroke-linecap="round"/>
      <path id="active-arc" d="M 122 356 A 164 164 0 1 1 404 188" stroke="url(#arcG)" stroke-width="26" stroke-linecap="round" stroke-dasharray="690" stroke-dashoffset="${detailed ? 690 : 0}"/>
      ${detailed ? '<line id="tick-80" x1="388" y1="196" x2="422" y2="178" stroke="#5eead4" stroke-width="8" stroke-linecap="round" opacity="0"/>' : ""}
      <g id="hitch-core" opacity="${detailed ? 0 : 1}">
        <rect x="148" y="264" width="66" height="36" rx="8" fill="#1e293b" stroke="#2dd4bf" stroke-width="5"/>
        ${detailed ? '<circle cx="172" cy="282" r="5" fill="#2dd4bf"/>' : ""}
        <path d="M 214 282 L 244 282 L 244 316 L 284 316" stroke="#e2e8f0" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="284" cy="292" r="18" fill="#2dd4bf" stroke="#0b1120" stroke-width="5"/>
        <path d="M 284 268 L 352 268 L 368 292 L 320 292" stroke="#e2e8f0" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>
        ${detailed ? '<line x1="146" y1="364" x2="366" y2="364" stroke="#14b8a6" stroke-opacity="0.55" stroke-width="6" stroke-linecap="round" stroke-dasharray="18 14"/>' : ""}
      </g>
      <g id="needle-grp"${detailed ? ' transform="rotate(-145 256 226)"' : ""}>
        <path d="M 256 226 L 346 184" stroke="#5eead4" stroke-width="10" stroke-linecap="round"/>
        <circle cx="256" cy="226" r="14" fill="#0b1120" stroke="#2dd4bf" stroke-width="7"/>
      </g>
    </svg>`,
  mount(duration, renderAt) {
    window.DURATION = duration;
    window.renderAt = renderAt;
    renderAt(0);
    if (!this.params.has("clean")) {
      const start = performance.now();
      (function loop(now) {
        renderAt(((now - start) / 1000) % duration);
        requestAnimationFrame(loop);
      })(start);
    }
  },
};
