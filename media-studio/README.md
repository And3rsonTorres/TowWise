# TowWise v3 Bilingual Video & Shorts Studio

Reproducible, 100% local-first video production suite powered by `shorts-and-guides` (**zero paid API keys**):

- **`bang-motion/`**: Deterministic HTML/Canvas/SVG opener & unified end card (`shared.js`, `opener-16x9.html`, `cta.html?aspect=16x9|9x16&lang=en|es`).
- **`stick-figure/`**: Deterministic 9:16 Canvas 2D cartoon animation (`payload-trap.html`) with Instagram/Shorts safe-area framing, whip transition, and payload-overload impact shake (`?lang=en` / `?lang=es`).
- **`walkthrough/`**: Unified bilingual `16:9` Flagship Walkthrough (`script.md` + `script.es.md`, `strings.json` + `strings.es.json`, single `scenes.js`).
- **`payload-trap/`**: Unified bilingual `9:16` Vertical Short (`script.md` + `script.es.md`, `strings.json` + `strings.es.json`, single `scenes.js`).

## Re-rendering Locally

```bash
# 1. Install prerequisites (Node 20+, FFmpeg, eSpeak NG for Spanish, Chrome)
npx --yes explainroo doctor --fetch --language es

# 2. Render deterministic bang-motion & stick-figure visual sub-clips (30fps H.264)
node media-studio/render-clips.mjs

# 3. Generate Kokoro narration, validate, and render EN (default) or ES (--lang es)
npx --yes explainroo voice media-studio/walkthrough
npx --yes explainroo check media-studio/walkthrough
npx --yes explainroo render media-studio/walkthrough --quality fast
npx --yes explainroo render media-studio/walkthrough --lang es --quality fast
```
