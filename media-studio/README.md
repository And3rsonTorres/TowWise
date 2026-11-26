# TowWise v3 Bilingual Video & Shorts Studio

Reproducible, 100% local-first video production suite powered by `shorts-and-guides` (**zero paid API keys**):

- **`bang-motion/`**: Deterministic HTML/Canvas/SVG openers & end cards (`opener-16x9.html`, `cta-16x9.html`, `cta-9x16.html`) supporting `?lang=en` and `?lang=es`.
- **`stick-figure/`**: Deterministic 9:16 Canvas 2D cartoon animation (`payload-trap.html`) with Instagram/Shorts safe-area framing, whip transition, and payload-overload impact shake (`?lang=en` / `?lang=es`).
- **`walkthrough-en/` & `walkthrough-es/`**: `16:9` Flagship TowWise v3 Walkthroughs combining `bang-motion` openers/CTAs, `explainroo` Rough.js diagrams, live Telemetry Teal app captures, and unified local Kokoro TTS + Whisper alignment.
- **`payload-trap-en/` & `payload-trap-es/`**: `9:16` Vertical Shorts (*"The 10,000 lb Payload Trap"* / *"La Trampa de Carga Útil de 10,000 lb"*) combining `stick-figure` cartoon hooks, `explainroo` live mobile TowWise v3 fixes, `bang-motion` CTAs, and burned-in bold captions.

## Re-rendering Locally

```bash
# 1. Install prerequisites (Node 20+, FFmpeg, eSpeak NG for Spanish, Chrome)
npx --yes explainroo doctor --fetch --language es

# 2. Render deterministic bang-motion & stick-figure visual sub-clips (30fps H.264)
node media-studio/render-clips.mjs

# 3. Generate Kokoro narration, verify frames, and render any project
npx --yes explainroo voice media-studio/walkthrough-en
npx --yes explainroo check media-studio/walkthrough-en
npx --yes explainroo render media-studio/walkthrough-en
npx --yes explainroo verify media-studio/walkthrough-en
```
