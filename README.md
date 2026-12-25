# 🚙 TowWise

<p align="center">
  <strong>High-Performance Vehicle Towing Capacity, Trailer Compatibility &amp; 80% Safety Advisor</strong>
</p>

<p align="center">
  <a href="https://github.com/And3rsonTorres/TowWise/actions/workflows/ci.yml"><img src="https://github.com/And3rsonTorres/TowWise/actions/workflows/ci.yml/badge.svg" alt="CI Build Status" /></a>
  <a href="https://github.com/And3rsonTorres/TowWise/releases"><img src="https://img.shields.io/github/v/release/And3rsonTorres/TowWise?color=00ED64&logo=github" alt="GitHub Release" /></a>
  <a href="https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FAnd3rsonTorres%2FTowWise&env=TOWING_URI,FEEDBACK_DB_URI"><img src="https://vercel.com/button" alt="Deploy with Vercel" /></a>
</p>

<p align="center">
  <!-- Tech Stack Badges with Official Brand Colors -->
  <a href="https://nextjs.org/"><img src="https://img.shields.io/badge/Next.js_16-000000?style=for-the-badge&logo=nextdotjs&logoColor=white" alt="Next.js 16" /></a>
  <a href="https://react.dev/"><img src="https://img.shields.io/badge/React_19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React 19" /></a>
  <a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript_5-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript 5" /></a>
  <a href="https://tailwindcss.com/"><img src="https://img.shields.io/badge/Tailwind_CSS_3.4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 3.4" /></a>
  <a href="https://www.mongodb.com/atlas"><img src="https://img.shields.io/badge/MongoDB_Atlas-47A248?style=for-the-badge&logo=mongodb&logoColor=white" alt="MongoDB Atlas" /></a>
  <a href="https://vpic.nhtsa.dot.gov/"><img src="https://img.shields.io/badge/NHTSA_vPIC-0284C7?style=for-the-badge&logo=speedtest&logoColor=white" alt="NHTSA vPIC" /></a>
  <a href="https://web.dev/explore/progressive-web-apps"><img src="https://img.shields.io/badge/PWA-100%25_Offline-14B8A6?style=for-the-badge&logo=pwa&logoColor=white" alt="PWA Offline Ready" /></a>
</p>

<p align="center">
  <!-- Verified Performance, Coverage & Security Badges -->
  <img src="https://img.shields.io/badge/Verified_Vehicles-2%2C132%2B_Wave_0-00ED64?style=flat-square&logo=mongodb&logoColor=white" alt="2132+ Verified Vehicles Wave 0" />
  <img src="https://img.shields.io/badge/Model_Years-1999--2027-14B8A6?style=flat-square&logo=databricks&logoColor=white" alt="Model Years 1999-2027" />
  <img src="https://img.shields.io/badge/Automakers-30%2B_Brands-0055FF?style=flat-square&logo=subaru&logoColor=white" alt="30+ Automakers" />
  <img src="https://img.shields.io/badge/Bilingual-EN_%2F_ES_(794_Keys)-0EA5E9?style=flat-square" alt="Bilingual EN / ES" />
  <img src="https://img.shields.io/badge/npm_audit-0_Vulnerabilities-10B981?style=flat-square&logo=npm&logoColor=white" alt="0 npm audit vulnerabilities" />
  <img src="https://img.shields.io/badge/Trim_Integrity-0_Anachronisms-10B981?style=flat-square&logo=shieldcheck&logoColor=white" alt="Trim Integrity Audited" />
</p>

<p align="center">
<img width="720" alt="TowWise Towing Telemetry & Safety Suite" src="https://github.com/user-attachments/assets/2f925e1d-4f0a-499c-beb9-93fd8623081e" />
</p>

> [!NOTE]
> ### 🚀 TowWise v4.5 · Programmatic Discovery, Reverse Lookup & Shareable Comparisons
>
> **TowWise v4.5** builds on the zero-vulnerability **Next.js 16.5 (Turbopack) + React 19 + Zod 4** Telemetry Teal suite with organic vehicle discovery, trailer-first reverse search, and automated weekly Extended NHTSA vPIC & OEM updates:
> - 🔎 **Safety-First Reverse Trailer Lookup (`/tow-capacity` & `GET /api/towing/search`)**: Start with your trailer's loaded weight (GVWR) to find qualifying vehicles—defaulting to TowWise's **80% continuous safety rule** with a Raw 100% Max toggle, structured Tow Type (`Conventional`, `Weight Distributing`, `Fifth Wheel`, `Gooseneck`), Body Style, Drivetrain, Make, and Year filters, plus a dedicated **"Find by Trailer"** homepage tab.
> - 🗂️ **Programmatic Vehicle SEO Hubs (`/vehicles/[make]/[model]/[year]`)**: Hybrid SSG + ISR pages for every make, model, and model-year featuring `BreadcrumbList` & `FAQPage` JSON-LD, dynamic `sitemap.ts`, structured `TowType` & `AxleRatio` specs, and the full interactive TowWise Telemetry Suite embedded directly on every vehicle page.
> - ⚖️ **Shareable Side-by-Side Comparisons (`/compare` & `/compare/[slug]`)**: Compare 2–3 vehicles with per-column year & trim selectors, a live 80% trailer-weight pass/fail simulator, and multi-year towing bar charts—with direct promotion from the floating comparison drawer.
> - 📷 **3-Tier Camera Tow Scanner, WDH Simulator & Adaptive Multi-Package Wizard**: Offline door-jamb/RPO/hitch scanning, interactive Weight Distribution Hitch FALR leveling physics, and conservative safe-default trim narrowing.
> - 🌐 **Full Bilingual EN/ES UI & Light/Dark Semantic Theme**: 794 verified EN/ES localization keys synced with `/guides` videos, plus adaptive Telemetry Teal & Signal Orange tokens (`light-dark()` + `.telemetry-stage` SVG viewports) and zero display ads.
> - 🛡️ **Hardened APIs & Weekly Extended vPIC/OEM Sync**: Shared [`guardRequest()`](app/lib/utils/guard.ts) with Zod 4 validation and optional Upstash Redis distributed rate limiting, paired with a slim offline PWA catalog (`<300 KB`) and weekly Sunday MongoDB Atlas specification rollouts via TowWisePY.

---

## Key Stats & Technical Metrics

```text
========================================================================================
   TOWWISE AUDITED METRICS DASHBOARD (v4.5.0 · Extended NHTSA vPIC & OEM Analysis)
========================================================================================
  • Live Atlas Catalog (Wave 0):  2,132 documents / 17,154 trims (weekly wave expansion)
  • Offline PWA Bundle Catalog:   1,222 core vehicles across 30 brands (<300 KB slim)
  • Model Year Coverage Target:   1999–2027 (Strict unreleased-year 404 & gen accuracy)
  • Anachronistic Trim Count:     0 Mismatched Trims / 0 Atlas Drift (audit-trims)
  • Runtime VIN Network Calls:    0 Calls (100% Offline self-hosted NHTSA vPIC)
  • Bilingual Localization:       794 EN/ES Keys (100% verified parity)
  • Automated Test Coverage:      14 Unit Suites + Live HTTP / Headless Chromium E2E
  • Dependency Security Audit:    0 Vulnerabilities (Next.js 16.5 · React 19 · Zod 4.6)
========================================================================================
```

---

## Table of Contents

* [Key Stats & Technical Metrics](#key-stats--technical-metrics)
* [Interactive Guides & Bilingual Launch Media](#interactive-guides--bilingual-launch-media)
* [Background](#background)
* [Features](#features)
* [Brand Coverage Matrix (30 Automakers)](#brand-coverage-matrix-30-automakers)
* [Architecture & 100% Offline Engine](#architecture--100-offline-engine)
* [Tech Stack & Official Brand Palettes](#tech-stack--official-brand-palettes)
* [Getting Started](#getting-started)
* [Testing & Quality Verification](#testing--quality-verification)
* [Database Configuration](#database-configuration)
* [Performance Benchmarks](#performance-benchmarks)
* [Annual NHTSA vPIC Maintenance](#annual-nhtsa-vpic-maintenance)
* [Trim Accuracy & Generation Integrity](#trim-accuracy--generation-integrity)
* [Disclaimer & Trademark Notice](#disclaimer--trademark-notice)
* [Authors & Development Note](#authors--development-note)

---

## Interactive Guides & Bilingual Launch Media

### 1. Offline Interactive Micro-Guides (`/guides` & Contextual `<dialog>` Triggers)
Four lightweight, reduced-motion-aware interactive SVG guides work **100% offline** in both the dedicated `/guides` hub and contextual **"Quick Guide"** buttons inside TowWise tools:
1. **Door-Jamb, RPO & Hitch Scan Guide** — embedded inside the 3-Tier Camera Tow Scanner (`CameraTowScanner`).
2. **Tongue Weight & Trailer Sway Physics** — interactive cargo-balance slider inside the Tongue Weight & Hitch Advisor (`TrailerAdvisor` Tab 2).
3. **Hitch Drop Measurement & WDH Leveling** — 3-step physical tape-measure check and trunnion-bar FALR explainer inside `HitchLevelingDiagram`.
4. **The 80% Safety Rule & Payload Trap** — stacked payload breakdown inside `TrailerAdvisor` Tab 3 & `TowPackageWizard`.

### 2. Bilingual Narrated Videos (English & Español)
Compressed, faststart web-optimized H.264 MP4s, `.vtt` caption tracks, and posters live in `public/media/` (explicitly bypassed by `public/sw.js` so offline PWA precaching remains lightweight), while full-bitrate 1080p broadcast masters for YouTube, Instagram Reels, and TikTok are archived in Google Drive:

| Video | Aspect | EN (`am_michael`) | ES (`em_alex`) | Engines |
| :--- | :---: | :--- | :--- | :--- |
| **TowWise v3 Complete Walkthrough** | `16:9` | `public/media/towwise-v3-walkthrough-en.mp4` | `public/media/towwise-v3-walkthrough-es.mp4` | `bang-motion` + `explainroo` |
| **The 10,000 lb Payload Trap (Short)** | `9:16` | `public/media/towwise-payload-trap-short-en.mp4` | `public/media/towwise-payload-trap-short-es.mp4` | `stick-figure` + `explainroo` + `bang-motion` |

- **1080p Broadcast Masters (MP4 + SRT + VTT)**: [TowWise v3 - Bilingual Videos & Shorts (Google Drive)](https://drive.google.com/drive/folders/1BKMofTJUV-o-k8mgM8_rsRidZqS8y6zo)
- **Reproducible Video Studio**: All deterministic HTML motion clips (`media-studio/bang-motion/`, `media-studio/stick-figure/`), bilingual scripts, and `explainroo` scene definitions live in [`media-studio/`](media-studio/README.md) with free local Kokoro TTS + Whisper alignment.

---

## Background

In vehicle and trailer rentals, customers frequently overestimate their vehicle's towing ability without considering transmission fluid heating, braking distances, payload ceilings, or dangerous trailer sway. TowWise bridges this gap by offering:
- Instant specification lookups across trucks, SUVs, crossovers, EVs, and compact sedans.
- 100% offline US & Canadian VIN decoding with zero government server dependencies.
- Clear Class I hitch guidance for compact cars (Corolla, Civic, Mazda3, Jetta, Impreza).
- An interactive safety advisor applying the industry-standard 80% continuous towing rule, tongue weight targets, payload budgeting, and WDH leveling physics.

---

## Features

* **3-Tier Camera Tow Scanner**:
  * 📷 **Tier 1 (Offline Barcode & Manual Codes)**: Instant local `BarcodeDetector` QR/barcode scanning plus offline Ford, GM, and Ram axle & RPO dictionary parsing.
  * 🧠 **Tier 2 (On-Device Multimodal AI)**: Private browser `LanguageModel` analysis when available.
  * ☁️ **Tier 3 (Optional Cloud Vision)**: Client-side canvas downscaling (`1280px` JPEG) with optional `GEMINI_API_KEY` extraction for door-jamb stickers, RPO labels, and hitch/7-pin hardware checks.
* **Adaptive Multi-Package Tow Wizard**:
  * 🧩 Progressively filters cab/bed configuration, engine, drivetrain, axle ratio, and factory tow package options with conservative safe-default capacity ranges and upgrade explanations.
* **Weight Distribution Hitch (WDH) & Hitch Drop/Rise Leveling Simulator**:
  * 📐 **Dynamic Leveling Visualizer**: Interactive side-profile diagram showing vehicle receiver, ball mount drop/rise shank, WDH trunnion-bar FALR tensioning, and trailer frame leveling angle.
  * ⚖️ **Suspension Squat Compensation**: Accounts for 1"–1.5" vehicle suspension drop under tongue weight for loaded towing precision.
  * 🔩 **Ball Mount & Ball Size Matching**: Recommends exact commercial drop/rise shank (2", 4", 6", 8" Drop or Rise) and required ball diameter (1-7/8", 2", 2-5/16").
* **Full Bilingual EN/ES Localization & Light/Dark Semantic Theme**:
  * 🌐 Zero-dependency `LocaleProvider` ([`app/lib/i18n/`](app/lib/i18n/)) covering 615 verified EN/ES keys across every calculator, modal, table, SVG micro-guide, and `/guides` video track with browser auto-detection and `localStorage` persistence.
  * 🎨 Semantic Light/Dark theme switcher (`next-themes`) using CSS custom properties, `color-scheme: light dark`, `light-dark()` progressive enhancement, `.telemetry-stage` SVG viewports, and Signal Orange safety warnings.
* **Progressive Web App (PWA) & 100% Offline Field Mode**:
  * 📲 **Installable Standalone App**: Add TowWise directly to iOS, Android, macOS, or Windows home screens.
  * 🌲 **Off-Grid Field Ready**: Service worker (`public/sw.js`) pre-caches the app shell, icons, and lookups for remote boat ramps and trailheads with zero cellular reception.
  * ⚡ **Live Connectivity Status**: Real-time indicator notifying when the app transitions into offline mode.
* **Advanced Towing & Weight Calculator Suite**:
  * ⚖️ **Multi-Metric Safety Dashboard**: Live gauges for 80% Towing Margin, Tongue Weight, Hitch Receiver Class, and Remaining Payload Headroom.
  * 🎯 **Tongue Weight & Hitch Class Matching**: Calculates 10%–15% target range, alerts on high-speed trailer sway risk (< 10%) or rear suspension squat (> 15%), and matches required SAE Hitch Class (I–V) with receiver tube dimensions (1-1/4", 2", 2-1/2", 3").
  * 📦 **Payload & Passenger Allowance Calculator**: Real-time vehicle payload headroom factoring in passengers (adult & child steppers), cargo, hitch hardware, and auto-synced tongue weight, with door-jamb placard override.
  * 🛡️ **80% Safety Rule & Trailer Compatibility**: Calculates recommended continuous towing limits (80% margin) and matches across 6 standard trailer categories.
* **Electric Vehicle (EV) Towing Range Estimator**:
  * ⚡ Automatically activates for electric pickups & SUVs (Rivian R1T/R1S, Tesla Cybertruck, Ford F-150 Lightning, Chevrolet Silverado EV, Tesla Model X/Y).
  * 🔋 Physics-based aerodynamic drag and trailer weight battery degradation model predicting real-world range reduction (~40%–58%) and charging stop intervals.
  * 🏎️ Interactive highway cruising speed slider demonstrating range sensitivity at 55 MPH vs. 65 MPH vs. 75 MPH.
* **Official Printable / PDF Tow Safety Clearance Certificate**:
  * 📄 One-click exportable certificate with vehicle specs, safety margins, tongue weight, and a pre-departure safety checklist (hitch pin, crossed chains, breakaway cable, trailer brakes, cold tire PSI).
  * 🖨️ Formatted with dedicated `@media print` CSS rules for clean, distraction-free printing or saving to PDF.
* **Deep-Link Shareable URLs & Side-by-Side Comparison**:
  * 🔗 URL parameter synchronization (`?year=...&make=...&model=...&trim=...`) for instant link sharing that auto-loads the vehicle on visit.
  * ⚖️ Pin up to 3 vehicles in the comparison drawer to evaluate towing capacities, payload ratings, hitch classes, and powertrains side-by-side.
* **3 Ways to Look Up Towing Limits**:
  * 🚗 **Vehicle Selector**: Step-by-step selector from Model Year **2000 through 2026**, Make, Model, and Trim package with generational accuracy, reset controls, and visual breadcrumbs.
  * ⚡ **Instant Autocomplete Search**: Start typing any vehicle name or filter by category pills (🛻 Trucks, 🚙 SUVs, 🚘 Compacts, ⚡ EVs & Hybrids).
  * 📋 **100% Offline US & Canadian VIN Decoder**: Enter any 17-character VIN with clipboard paste support, real-time character counter, country flags, and interactive WMI/VDS breakdown diagram.
* **Hardened APIs & Optional Distributed Rate Limiting**:
  * 🔒 Shared [`guardRequest()`](app/lib/utils/guard.ts) enforces same-origin validation, streaming payload byte limits, regex-safe MongoDB lookups (`exactCi()`), strict Zod 4 schemas, and per-IP rate limits (optional Upstash Redis REST pipeline with automatic in-memory fallback).
* **Small Car & Compact Vehicle Towing Support**:
  * Dedicated Class I hitch specifications (1,000–1,500 lbs max gross trailer weight, 100–150 lbs tongue weight) with unbraked vs. braked trailer and transmission cooling guidance (Corolla, Civic, Impreza, Mazda3, Jetta, Elantra, etc.).
* **Feedback & Vehicle Inquiries System**:
  * Write-only `POST /api/contact` form with category selection, 5-star ratings, and auto-attached vehicle context persisting to MongoDB Atlas (`Towing/contacts`) with non-PII serverless logging fallback.

---

## Brand Coverage Matrix (30 Automakers)

All 30 major automotive brands have generation-accurate coverage in MongoDB Atlas (`Towing/capacities`), with **1,222 core models across all 30 makes** also bundled in [`app/lib/data/vehicleData.ts`](app/lib/data/vehicleData.ts) for zero-config offline operation.

<details>
<summary><strong>View all 30 covered automakers (2,528 verified Atlas docs · 2000–2026)</strong></summary>

| Brand Badge | Automaker | Verified Docs | Production Years | Key Models Included |
| :---: | :--- | :---: | :---: | :--- |
| <img src="https://img.shields.io/badge/Acura-E82127?style=flat-square&logo=honda&logoColor=white" alt="Acura" /> | **Acura** | **50** | 2000–2026 | MDX (Gen 1–4), RDX (Gen 1–3), Integra, 3.5RL |
| <img src="https://img.shields.io/badge/Audi-BB0A30?style=flat-square&logo=audi&logoColor=white" alt="Audi" /> | **Audi** | **72** | 2000–2026 | Q7, Q5, allroad quattro, A6, A4 |
| <img src="https://img.shields.io/badge/BMW-0066B1?style=flat-square&logo=bmw&logoColor=white" alt="BMW" /> | **BMW** | **111** | 2000–2026 | X5, X3, X7, 3-Series, 5-Series |
| <img src="https://img.shields.io/badge/Buick-C8102E?style=flat-square&logo=generalmotors&logoColor=white" alt="Buick" /> | **Buick** | **35** | 2000–2026 | Enclave, Rainier, Rendezvous, LeSabre |
| <img src="https://img.shields.io/badge/Cadillac-1B365D?style=flat-square&logo=generalmotors&logoColor=white" alt="Cadillac" /> | **Cadillac** | **47** | 2000–2026 | Escalade, SRX, XT5, XT6 |
| <img src="https://img.shields.io/badge/Chevrolet-CD9834?style=flat-square&logo=chevrolet&logoColor=white" alt="Chevrolet" /> | **Chevrolet** | **171** | 2000–2026 | Silverado 1500/2500, Tahoe, Suburban, Colorado, Traverse |
| <img src="https://img.shields.io/badge/Chrysler-002C6C?style=flat-square&logo=stellantis&logoColor=white" alt="Chrysler" /> | **Chrysler** | **28** | 2000–2026 | Pacifica, Town & Country, 300, Aspen |
| <img src="https://img.shields.io/badge/Dodge-BA0C2F?style=flat-square&logo=dodge&logoColor=white" alt="Dodge" /> | **Dodge** | **41** | 2000–2026 | Durango, Ram 1500 (pre-2011), Grand Caravan |
| <img src="https://img.shields.io/badge/Ford-003478?style=flat-square&logo=ford&logoColor=white" alt="Ford" /> | **Ford** | **301** | 2000–2026 | F-150, F-250/350, Expedition, Explorer, Ranger, Bronco |
| <img src="https://img.shields.io/badge/GMC-C41230?style=flat-square&logo=generalmotors&logoColor=white" alt="GMC" /> | **GMC** | **134** | 2000–2026 | Sierra 1500/2500, Yukon, Yukon XL, Canyon, Acadia |
| <img src="https://img.shields.io/badge/Honda-CC0000?style=flat-square&logo=honda&logoColor=white" alt="Honda" /> | **Honda** | **155** | 2000–2026 | Pilot, Ridgeline, Odyssey, Passport, CR-V, Accord, Civic |
| <img src="https://img.shields.io/badge/Hyundai-002C6C?style=flat-square&logo=hyundai&logoColor=white" alt="Hyundai" /> | **Hyundai** | **42** | 2000–2026 | Palisade, Santa Fe, Tucson, Elantra |
| <img src="https://img.shields.io/badge/Infiniti-505050?style=flat-square&logo=nissan&logoColor=white" alt="Infiniti" /> | **Infiniti** | **46** | 2000–2026 | QX60, QX80, QX4, FX35/45 |
| <img src="https://img.shields.io/badge/Jeep-FFD100?style=flat-square&logo=jeep&logoColor=black" alt="Jeep" /> | **Jeep** | **90** | 2000–2026 | Grand Cherokee, Wrangler, Gladiator, Cherokee |
| <img src="https://img.shields.io/badge/Kia-05141F?style=flat-square&logo=kia&logoColor=white" alt="Kia" /> | **Kia** | **64** | 2000–2026 | Telluride, Sorento, Sportage, Sedona, Carnival, Forte |
| <img src="https://img.shields.io/badge/Land_Rover-005A2B?style=flat-square&logo=landrover&logoColor=white" alt="Land Rover" /> | **Land Rover** | **59** | 2000–2026 | Range Rover, Range Rover Sport, Defender, Discovery |
| <img src="https://img.shields.io/badge/Lexus-000000?style=flat-square&logo=lexus&logoColor=white" alt="Lexus" /> | **Lexus** | **107** | 2000–2026 | RX 350/450h, GX 460/550, LX 470/570/600 |
| <img src="https://img.shields.io/badge/Lincoln-20232A?style=flat-square&logo=ford&logoColor=white" alt="Lincoln" /> | **Lincoln** | **48** | 2000–2026 | Navigator, Aviator, MKX, Nautilus |
| <img src="https://img.shields.io/badge/Mazda-101010?style=flat-square&logo=mazda&logoColor=white" alt="Mazda" /> | **Mazda** | **74** | 2000–2026 | CX-9, CX-90, CX-5, Tribute, B-Series, Mazda3 |
| <img src="https://img.shields.io/badge/Mercedes-000000?style=flat-square&logo=mercedes&logoColor=white" alt="Mercedes-Benz" /> | **Mercedes-Benz** | **103** | 2000–2026 | GLE, GLS, ML-Class, GL-Class, Sprinter, E-Class |
| <img src="https://img.shields.io/badge/Mitsubishi-E60012?style=flat-square&logo=mitsubishi&logoColor=white" alt="Mitsubishi" /> | **Mitsubishi** | **39** | 2000–2026 | Outlander, Montero Sport, Eclipse Cross |
| <img src="https://img.shields.io/badge/Nissan-C3002F?style=flat-square&logo=nissan&logoColor=white" alt="Nissan" /> | **Nissan** | **107** | 2000–2026 | Titan, Armada, Pathfinder, Frontier, Murano, Rogue |
| <img src="https://img.shields.io/badge/Porsche-D5001C?style=flat-square&logo=porsche&logoColor=white" alt="Porsche" /> | **Porsche** | **34** | 2003–2026 | Cayenne (2003+), Macan (2015+) |
| <img src="https://img.shields.io/badge/RAM-000000?style=flat-square&logo=ram&logoColor=white" alt="RAM" /> | **RAM** | **52** | 2011–2026 | RAM 1500, 2500, 3500 (post-2010 spin-off) |
| <img src="https://img.shields.io/badge/Rivian-F47521?style=flat-square&logo=rivian&logoColor=white" alt="Rivian" /> | **Rivian** | **10** | 2022–2026 | R1T, R1S |
| <img src="https://img.shields.io/badge/Subaru-013C74?style=flat-square&logo=subaru&logoColor=white" alt="Subaru" /> | **Subaru** | **107** | 2000–2026 | Outback, Forester, Crosstrek, Ascent, Impreza |
| <img src="https://img.shields.io/badge/Tesla-E82127?style=flat-square&logo=tesla&logoColor=white" alt="Tesla" /> | **Tesla** | **27** | 2016–2026 | Model X (2016+), Model Y (2020+), Cybertruck (2024+) |
| <img src="https://img.shields.io/badge/Toyota-EB0A1E?style=flat-square&logo=toyota&logoColor=white" alt="Toyota" /> | **Toyota** | **270** | 2000–2026 | Tundra, Tacoma, Sequoia, 4Runner, Highlander, RAV4 |
| <img src="https://img.shields.io/badge/Volkswagen-001E50?style=flat-square&logo=volkswagen&logoColor=white" alt="Volkswagen" /> | **Volkswagen** | **33** | 2000–2026 | Atlas, Touareg, Tiguan, Jetta, Golf |
| <img src="https://img.shields.io/badge/Volvo-003057?style=flat-square&logo=volvo&logoColor=white" alt="Volvo" /> | **Volvo** | **71** | 2000–2026 | XC90, XC60, XC70, V90 Cross Country |
| **Total Verified** | **All 30 Brands** | **2,528** | **2000–2026** | **0 Trim Mismatches · Generation-Accurate Coverage** |

</details>

---

## Architecture & 100% Offline Engine

TowWise operates **100% offline** at runtime without relying on live government servers:
- **Self-Hosted NHTSA vPIC Engine** ([`app/lib/nhtsa/localVpicDatabase.ts`](app/lib/nhtsa/localVpicDatabase.ts)):
  - Embedded World Manufacturer Identifier (WMI) registry covering 26+ makes and 70+ country codes.
  - 10th-character VIN model year map covering 1980 through 2039.
  - Vehicle Descriptor Section (VDS) pattern matcher for instant local identification.
  - Direct integration with MongoDB `Towing/capacities` (2,510+ vehicles) and embedded fallback catalog ([`app/lib/data/vehicleData.ts`](app/lib/data/vehicleData.ts), 674 vehicles across 23 makes).
  - **Zero runtime external VIN network calls** — eliminates API rate limits, latency, and government downtime.

---

## Tech Stack & Official Brand Palettes

### Frontend
- **Framework**: [Next.js 16 App Router (Turbopack)](https://nextjs.org/) (`next@^16.5.0` — `#000000`) & [React 19](https://react.dev/) (`react@^19.3.1`), with `optimizePackageImports` (`@heroui/react`), `next/dynamic` code splitting, and fast Turbopack production builds
- **UI Library**: [HeroUI](https://heroui.com/) (`@heroui/react@^2.8.10` — `#000000`)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/) (`tailwindcss@^3.4.19` — `#06B6D4`)
- **Animations**: Reduced-motion CSS compositor keyframes (`@media (prefers-reduced-motion: no-preference)`) in [`app/globals.css`](app/globals.css) — zero third-party runtime motion JS
- **Theming**: [next-themes](https://github.com/pacocoursey/next-themes) (`next-themes@^0.4.6`) with semantic Light/Dark CSS tokens (`color-scheme: light dark`, `light-dark()` progressive enhancement, `.telemetry-stage` SVG viewports) and Signal Orange safety cautions
- **Internationalization**: Zero-dependency EN/ES `LocaleProvider` ([`app/lib/i18n/`](app/lib/i18n/)) with 615 verified keys across all primary & secondary views, browser auto-detection, `localStorage` persistence, and automatic `/guides` video sync
- **Forms & Validation**: [React Hook Form](https://react-hook-form.com/) (`^7.92.0`), [`@hookform/resolvers`](https://github.com/react-hook-form/resolvers) (`^5.9.2`), [Zod 4](https://zod.dev/) (`^4.6.7` — `#3E67B1`), and [react-hot-toast](https://react-hot-toast.com/) (`^2.6.1`)
- **Tooling**: Native ESLint 9 flat config ([`eslint.config.mjs`](eslint.config.mjs) using `eslint-config-next/core-web-vitals` & React 19 Hook rules via `eslint .`), TypeScript 5, and **0 `npm audit` vulnerabilities**

### Backend & Data
- **API Routes**: Next.js 16 App Router (`/api/towing`, `/api/vin`, `/api/contact` POST-only, `/api/vision/tow-package`)
- **API Hardening**: Shared zero-dependency [`guardRequest()`](app/lib/utils/guard.ts) — same-origin check, per-IP rate limits (vision 5/min & 25/day · contact 3/min · vin/towing 60/min) with optional distributed Upstash Redis REST pipeline (`UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`) and in-memory fallback, streaming payload caps, escaped Mongo regex queries (`exactCi()`), and Zod 4 (`z.flattenError`) schemas
- **VIN Engine**: 100% Offline Local US DOT NHTSA vPIC Engine (`#0284C7`)
- **Database**: MongoDB Atlas (`Towing/capacities` and `Towing/contacts` — `#47A248`) via Mongoose (`^9.13.6`)
- **Maintenance**: Annual NHTSA vPIC Dataset Updater CLI (`npm run update-vpic`)

---

## Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment (Optional)
TowWise works out-of-the-box with zero configuration using its embedded catalog. To connect to MongoDB Atlas or enable optional cloud services, copy [`.env.example`](.env.example) to `.env.local`:

```bash
cp .env.example .env.local
```

```bash
# Vehicle Towing Capacities (Database: Towing, Collection: capacities)
TOWING_URI="mongodb+srv://<username>:<password>@<cluster>.mongodb.net/Towing?retryWrites=true&w=majority&appName=TowWise"

# Feedback & Inquiries (Database: Towing, Collection: contacts)
FEEDBACK_DB_URI="mongodb+srv://<username>:<password>@<cluster>.mongodb.net/Towing?retryWrites=true&w=majority&appName=TowWise"

# Optional: Non-blocking feedback alert routing for missing_vehicle & incorrect_spec reports
# (Name and Email are redacted from alerts and kept privately in MongoDB Atlas)
# GITHUB_FEEDBACK_TOKEN=""
# GITHUB_REPO="owner/repo"
# DISCORD_WEBHOOK_URL=""

# Optional: Cloud Vision tier of the camera scanner (falls back to offline tiers when unset)
GEMINI_API_KEY=""

# Optional: Distributed API rate limiter via Upstash Redis REST (falls back to per-instance in-memory when unset)
# UPSTASH_REDIS_REST_URL=""
# UPSTASH_REDIS_REST_TOKEN=""

# Optional: Set to 1 ONLY for local load testing (e.g. `RATE_LIMIT_DISABLED=1 npm run benchmark`)
# RATE_LIMIT_DISABLED="1"
```

> Feedback is write-only via `POST /api/contact`; read full submissions (including submitter Name/Email) directly in MongoDB Atlas (`Towing/contacts`). When `GITHUB_FEEDBACK_TOKEN` + `GITHUB_REPO` and/or `DISCORD_WEBHOOK_URL` are configured, missing-vehicle and spec-correction reports also dispatch a PII-redacted alert without ever blocking or failing the user's submission.

### 3. Verify Database Connection (Optional)
Run the diagnostic test script if `TOWING_URI` is configured:
```bash
node scripts/test-mongo.mjs
```

### 4. Run the Development Server
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Testing & Quality Verification

Run the full local quality, security, and end-to-end verification suite:

```bash
# TypeScript strict type checking
npx tsc --noEmit

# ESLint 9 flat config (Next.js Core Web Vitals + React 19 Hook rules)
npm run lint

# 14 unit test suites (Calculations, EV, Hitch Drop, WDH, Trim Simplifier, Guard/Upstash, 794-key EN/ES i18n, WCAG Contrast, Search Aliases, Recent Vehicles, VIN, Catalog Integrity, Feedback, Slugs & Reverse Lookup)
npm test

# Production build (Next.js 16 Turbopack)
npm run build

# Live HTTP security checks + real Headless Chromium CDP UI, SEO, Reverse Lookup, Compare, theme, i18n, lazy-chunk & CSP smoke test
npm run test:e2e

# Dependency vulnerability audit
npm audit
```

---

## Database Configuration

### Collections
- **`Towing/capacities`**: Stores verified vehicle towing specifications, structured `TowType` & `AxleRatio` fields, engine options, drivetrains, and manufacturer notes (backed by compound indexes for reverse trailer-weight queries).
- **`Towing/contacts`**: Captures user reviews, bug reports, and missing vehicle requests submitted via the contact form.

### Seeding Vehicles (Optional)
To populate or restore the `capacities` collection with the comprehensive vehicle catalog:
```bash
npm run seed
```

---

## Performance Benchmarks

TowWise includes an automated high-concurrency performance benchmark suite (`scripts/benchmark.mjs`) verifying low-latency responses across SSR and API endpoints:

```bash
RATE_LIMIT_DISABLED=1 npm run benchmark
```

### Baseline Benchmark Results (MongoDB Atlas + Production Server)
| Endpoint / Operation | Average Latency | P95 Latency | Concurrency / Load | Throughput | Status |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Homepage UI Shell** | **1.89 ms** | 2.63 ms | Single / SSR | ~520 req/s | `200 OK` |
| **Offline VIN Decoder** | **20.43 ms** | 25.30 ms | 30 concurrent reqs | ~98 req/s | `100% Success` |
| **Filtered Towing Specs** | **23.03 ms** | 28.53 ms | 30 concurrent reqs | ~160 req/s | `100% Success` |
| **MongoDB Atlas Capacities** | **20.40 ms** | 27.75 ms | Single / Live Atlas | ~49 req/s | `200 OK` |
| **Full 2,510+ Catalog** | **175.42 ms** | 284.56 ms | 20 concurrent reqs | ~14 req/s | `100% Success` |

---

## Weekly NHTSA vPIC Maintenance

The application runtime is 100% offline-capable. A scheduled GitHub Actions workflow ([`.github/workflows/vpic-refresh.yml`](.github/workflows/vpic-refresh.yml)) runs every **Sunday at 06:00 UTC** (one hour after TowWisePY's weekly Extended NHTSA vPIC & OEM MongoDB Atlas wave sync) and supports manual `workflow_dispatch` runs to refresh `app/lib/nhtsa/vpicCache.json`, verify `npm run audit-trims` and `npm test`, and open a Pull Request whenever NHTSA publishes new models.

You can also run the updater manually at any time:

```bash
npm run update-vpic
```

This CLI tool queries the US DOT NHTSA vPIC catalog, guards against empty or partial outages, skips no-op timestamp-only diffs, and updates `app/lib/nhtsa/vpicCache.json` so the web app stays 100% offline at runtime.

---

## Trim Accuracy & Generation Integrity

TowWise includes auditing and sanitization tools (enforced automatically in CI via [`.github/workflows/ci.yml`](.github/workflows/ci.yml)) to guarantee trims accurately reflect vehicle release dates, schema rules, and Atlas-vs-offline parity across 1999–2027:

```bash
# Audit bundled offline catalog (app/lib/data/vehicleData.ts) + MongoDB Atlas (when TOWING_URI is set)
npm run audit-trims

# Audit bundled offline catalog only
npm run audit-trims -- --offline

# Sanitize MongoDB Atlas records to generation-accurate regular versions
npm run sanitize-trims
```

---

## Disclaimer & Trademark Notice

TowWise is an independent, community-driven information tool developed solely for informational and educational purposes.

- **Non-Affiliation**: TowWise is **not affiliated with, associated with, authorized by, endorsed by, or in any way officially connected with any automotive manufacturer, brand, or subsidiary** mentioned in this project (including but not limited to Ford, Chevrolet, Toyota, Honda, Subaru, Acura, Ram, GMC, Jeep, and others).
- **Trademarks & Intellectual Property**: All product names, company names, logos, brand names, vehicle model names, trim designations, and registered trademarks belong exclusively to their respective owners. TowWise does not own, claim, or represent any rights, ownership, or licensing to these trademarks, patents, or intellectual property.
- **Safety Advisory**: All towing capacities, payload ratings, GCWR metrics, and technical specifications are aggregated from public safety datasets (such as Extended NHTSA vPIC analysis) and published manufacturer documentation. Towing ratings vary by configuration, packages, passengers, and cargo. **Always consult your vehicle's official owner's manual, driver-side door jamb tire/certification label, and authorized dealership or manufacturer specifications before towing or configuring towing equipment.**

---

## Authors & Development Note

- [Anderson Torres](https://www.github.com/and3rsontorres)
- **AI-Assisted Development (v1.2 → v4.5.0)**: Starting with **v1.2**, TowWise has been developed with **AI assistance** — advancing from `v1.2` to **`v3.0.0`** (Telemetry Teal design system, WDH & hitch-drop physics simulator, Adaptive Multi-Package Wizard, 3-Tier Camera Scanner, offline `/guides` hub, and bilingual launch media studio), through **`v3.1–v4.0`** (API hardening & optional Upstash Redis distributed rate limiting, Light/Dark semantic tokens, full EN/ES i18n, CSS compositor bundle diet, ESLint 9, Next.js 16.5 Turbopack, React 19, HeroUI 2.8, Zod 4.6, and headless Chromium E2E testing), up to **`v4.5.0`** (Programmatic `/vehicles` SEO hubs with Hybrid SSG/ISR & JSON-LD, Safety-First Reverse Trailer Lookup `/tow-capacity` & `/api/towing/search`, Shareable `/compare` Studio, structured `TowType`/`AxleRatio` schema, 794 EN/ES keys, and weekly Extended NHTSA vPIC & OEM MongoDB Atlas rollouts).
