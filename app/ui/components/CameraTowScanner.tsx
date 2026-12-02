"use client";

import React, { useState, useRef, useEffect } from "react";
import { Modal, ModalContent, ModalHeader, ModalBody, ModalFooter, Button, Chip, Input, Tabs, Tab, Spinner } from "@heroui/react";
import { parseStickerText, StickerScanResult } from "@/app/lib/utils/OemTowCodes";
import QuickGuideButton from "./guides/QuickGuideModal";
import { isImeEnter } from "../primitives/hooks";
import { DARK_MODAL_CLASSES, ChipTone } from "../primitives/TelemetryPrimitives";
import type { VisionScanMode } from "@/app/lib/utils/Validations";

export type CameraScanMode = VisionScanMode;

interface CameraTowScannerProps {
  isOpen: boolean;
  onClose: () => void;
  vehicleLabel?: string;
  onScanApplied: (result: StickerScanResult) => void;
}

const MODE_INFO: Record<CameraScanMode, { tab: string; title: string; guide: string; badge: string; prompt: string }> = {
  door_jamb: {
    tab: "1. Door-Jamb Sticker",
    title: "Door-Jamb Sticker & VIN",
    guide: "Point at the driver-side B-pillar Tire & Loading sticker (yellow/white) or certification label to capture exact Payload, GVWR, VIN barcode, and AXLE code.",
    badge: "Payload + Axle Code",
    prompt: "Read this vehicle door-jamb sticker. Return compact JSON: {vin, payloadLbs, gvwrLbs, axleCode, axleRatio, summary}.",
  },
  rpo_sticker: {
    tab: "2. RPO / Window Sticker",
    title: "RPO / Window Sticker",
    guide: "Scan your glovebox RPO/SPID QR code or Monroney window sticker to detect factory Tow Packages (e.g. Ford 53T/53C, GM NHT/Z82, Ram AHC).",
    badge: "Tow Package Codes",
    prompt: "Read this vehicle RPO or window sticker. Return compact JSON: {rpoCodes, towPackageName, axleRatio, summary}.",
  },
  hardware_check: {
    tab: "3. Hitch & Hardware",
    title: "Hitch & Hardware Photo",
    guide: "Take a photo of your rear hitch receiver & 7-pin plug (or dash Trailer Brake Controller) to verify hitch class and factory tow prep.",
    badge: "Visual Inspection",
    prompt: "Inspect this vehicle hitch receiver or brake controller. Return compact JSON: {hitchClass, has7Pin, hasBrakeController, summary}.",
  },
};

const toDataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });

/** Downscales photos to ≤`max`px JPEG before upload; falls back to the original file if the browser can't decode it. */
const downscaleImage = async (file: File, max = 1280): Promise<{ data: string; mimeType: string }> => {
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const canvas = Object.assign(document.createElement("canvas"), { width: Math.round(bmp.width * scale), height: Math.round(bmp.height * scale) });
    canvas.getContext("2d")?.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    bmp.close?.();
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.85));
    if (blob) return { data: await toDataUrl(blob), mimeType: "image/jpeg" };
  } catch {
    /* fall back to the original file below */
  }
  return { data: await toDataUrl(file), mimeType: file.type || "image/jpeg" };
};

export default function CameraTowScanner({ isOpen, onClose, vehicleLabel = "", onScanApplied }: CameraTowScannerProps) {
  const [scanMode, setScanMode] = useState<CameraScanMode>("door_jamb");
  const [manualInput, setManualInput] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [scanResult, setScanResult] = useState<StickerScanResult | null>(null);
  const [deviceAiAvailable, setDeviceAiAvailable] = useState(false);
  const [barcodeApiAvailable, setBarcodeApiAvailable] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    setBarcodeApiAvailable("BarcodeDetector" in window);
    (async () => {
      try {
        const lm = (window as any).LanguageModel;
        const avail = await lm?.availability?.({ expectedInputs: [{ type: "image" }] });
        setDeviceAiAvailable(avail === "available" || avail === "readily");
      } catch {
        setDeviceAiAvailable(false);
      }
    })();
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const tryOfflineBarcode = async (file: File): Promise<StickerScanResult | null> => {
    if (typeof window === "undefined" || !("BarcodeDetector" in window)) return null;
    try {
      const detector = new (window as any).BarcodeDetector({ formats: ["qr_code", "code_39", "code_128", "pdf417", "data_matrix"] });
      const bitmap = await createImageBitmap(file);
      const barcodes = await detector.detect(bitmap);
      bitmap.close?.();
      const raw = (barcodes || []).map((b: any) => b.rawValue || "").filter(Boolean).join(" ");
      if (!raw) return null;
      const parsed = parseStickerText(raw, "barcode");
      return parsed.vin || parsed.axleRatio || parsed.towPackageName || parsed.payloadLbs ? parsed : null;
    } catch {
      return null;
    }
  };

  const tryOnDeviceAi = async (file: File, mode: CameraScanMode): Promise<StickerScanResult | null> => {
    const lm = typeof window !== "undefined" ? (window as any).LanguageModel : null;
    if (!deviceAiAvailable || !lm?.create) return null;
    let session: any = null;
    try {
      session = await lm.create({ expectedInputs: [{ type: "image" }, { type: "text" }] });
      const rawResp = await session.prompt([{ role: "user", content: [{ type: "text", value: MODE_INFO[mode].prompt }, { type: "image", value: file }] }]);
      const match = String(rawResp).match(/\{[\s\S]*\}/);
      if (!match) return null;
      const parsed = JSON.parse(match[0]);
      const base = parseStickerText(`${parsed.vin || ""} ${parsed.axleCode || ""} ${Array.isArray(parsed.rpoCodes) ? parsed.rpoCodes.join(" ") : ""} ${parsed.axleRatio || ""}`, "device_ai");
      return {
        ...base,
        source: "device_ai",
        payloadLbs: parsed.payloadLbs || base.payloadLbs,
        gvwrLbs: parsed.gvwrLbs || base.gvwrLbs,
        towPackageName: parsed.towPackageName || base.towPackageName,
        hitchClass: parsed.hitchClass || undefined,
        has7Pin: typeof parsed.has7Pin === "boolean" ? parsed.has7Pin : undefined,
        hasBrakeController: typeof parsed.hasBrakeController === "boolean" ? parsed.hasBrakeController : base.hasBrakeController,
        confidence: "high",
        summary: parsed.summary || base.summary,
      };
    } catch {
      return null;
    } finally {
      session?.destroy?.();
    }
  };

  const tryCloudVision = async (file: File, mode: CameraScanMode): Promise<StickerScanResult | null> => {
    if (typeof navigator !== "undefined" && !navigator.onLine) return null;
    const { data: imageBase64, mimeType } = await downscaleImage(file);
    const resp = await fetch("/api/vision/tow-package", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ imageBase64, mimeType, mode, vehicleHint: vehicleLabel }),
    });
    if (!resp.ok) return null;
    const data = await resp.json();
    return data.fallbackToOffline ? null : (data as StickerScanResult);
  };

  const handlePhotoSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPreviewUrl(URL.createObjectURL(file));
    setIsAnalyzing(true);
    setScanResult(null);

    const tiers = [
      { enabled: true, msg: "Tier 1: Checking offline VIN / RPO barcodes...", ok: "Decoded instantaneously offline via native BarcodeDetector.", run: () => tryOfflineBarcode(file) },
      { enabled: deviceAiAvailable, msg: "Tier 2: Analyzing photo locally with On-Device Browser AI...", ok: "Analyzed 100% privately with On-Device Browser AI.", run: () => tryOnDeviceAi(file, scanMode) },
      { enabled: true, msg: "Tier 3: Analyzing photo with TowWise Cloud Vision...", ok: "Analyzed via Cloud Vision & verified against OEM code database.", run: () => tryCloudVision(file, scanMode) },
    ];

    try {
      for (const tier of tiers) {
        if (!tier.enabled) continue;
        setStatusMessage(tier.msg);
        const res = await tier.run();
        if (res) {
          setScanResult(res);
          setStatusMessage(tier.ok);
          return;
        }
      }
      setStatusMessage("No barcode detected and Cloud Vision is offline/unconfigured. Type your Door-Jamb Axle Code (e.g. L6) or RPO code (e.g. NHT, 53T) below for instant offline decoding!");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleManualDecode = () => {
    if (!manualInput.trim()) return;
    const parsed = parseStickerText(manualInput, "manual_code");
    setScanResult(parsed);
    setStatusMessage(
      parsed.matchedCodes.length || parsed.payloadLbs || parsed.axleRatio
        ? "Decoded offline using TowWise OEM Axle & RPO Dictionary!"
        : "Try entering a known code like Ford 'L6' or '53T', GM 'NHT' or 'GT4', Ram 'DMH', or 'Payload 1650 lbs'."
    );
  };

  const detectedBadges: { label: string; color: ChipTone }[] = scanResult
    ? [
        scanResult.axleRatio && { label: `Axle: ${scanResult.axleRatio}`, color: "warning" as ChipTone },
        scanResult.towPackageName && { label: `Package: ${scanResult.towPackageName}`, color: "primary" as ChipTone },
        scanResult.payloadLbs && { label: `Door-Jamb Payload: ${scanResult.payloadLbs.toLocaleString()} lbs`, color: "success" as ChipTone },
        scanResult.hitchClass && { label: `Hitch: ${scanResult.hitchClass}`, color: "secondary" as ChipTone },
        scanResult.hasBrakeController && { label: "✓ Brake Controller", color: "success" as ChipTone },
      ].filter((x): x is { label: string; color: ChipTone } => Boolean(x))
    : [];

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="2xl" scrollBehavior="inside" classNames={DARK_MODAL_CLASSES}>
      <ModalContent>
        <ModalHeader className="flex flex-col gap-1">
          <div className="flex items-center justify-between pr-6">
            <h3 className="text-lg font-bold">📷 V3 Tow Package Camera &amp; Code Scanner</h3>
            <div className="flex items-center gap-1.5">
              {barcodeApiAvailable && <Chip size="sm" color="success" variant="flat" className="text-[10px]">Offline Barcode</Chip>}
              {deviceAiAvailable && <Chip size="sm" color="secondary" variant="flat" className="text-[10px]">On-Device AI Ready</Chip>}
            </div>
          </div>
          <p className="text-xs font-normal text-ink-subtle">
            Automatically pinpoint your exact tow package, axle ratio, and door-jamb payload{vehicleLabel ? ` for ${vehicleLabel}` : ""}.
          </p>
        </ModalHeader>

        <ModalBody className="gap-4 py-4">
          <Tabs
            selectedKey={scanMode}
            onSelectionChange={(k) => setScanMode(k as CameraScanMode)}
            color="primary"
            variant="bordered"
            size="sm"
            classNames={{ tabList: "w-full bg-surface-deep/70 border-edge", tabContent: "text-xs font-semibold" }}
          >
            {(Object.keys(MODE_INFO) as CameraScanMode[]).map((k) => (
              <Tab key={k} title={MODE_INFO[k].tab} />
            ))}
          </Tabs>

          <div className="bg-surface-deep/70 border border-edge rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-bold text-ink">{MODE_INFO[scanMode].title}</span>
              <div className="flex items-center gap-2">
                <QuickGuideButton guideId="sticker-scan" label="Where to find labels" compact />
                <Chip size="sm" color="primary" variant="flat" className="text-[11px] font-semibold">{MODE_INFO[scanMode].badge}</Chip>
              </div>
            </div>
            <p className="text-xs text-ink-muted leading-relaxed">{MODE_INFO[scanMode].guide}</p>

            <input ref={fileInputRef} type="file" accept="image/*" capture="environment" onChange={handlePhotoSelected} className="hidden" aria-label="Capture or upload vehicle sticker or hitch photo" />

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Button color="primary" variant="shadow" size="sm" isDisabled={isAnalyzing} onPress={() => fileInputRef.current?.click()} className="font-semibold">
                {isAnalyzing ? <><Spinner size="sm" color="current" /> Analyzing...</> : "📸 Take Photo / Upload Image"}
              </Button>
              <span className="text-[11px] text-ink-subtle">3-Tier Engine: Offline Barcode → On-Device AI → Cloud Vision</span>
            </div>

            {previewUrl && (
              <div className="mt-2 rounded-lg overflow-hidden border border-edge max-h-40 flex justify-center bg-black">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={previewUrl} alt="Captured sticker or hitch preview" className="max-h-40 object-contain" />
              </div>
            )}
          </div>

          <div className="bg-surface-raised/40 border border-edge-strong/70 rounded-xl p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">⚡ Instant 100% Offline Code Lookup</span>
              <span className="text-[11px] text-ink-subtle">Ford • GM • Ram • Toyota</span>
            </div>
            <div className="flex gap-2">
              <Input
                size="sm"
                placeholder="e.g. L6 53T, NHT GT4, DMH, or Payload 1650 lbs"
                value={manualInput}
                onChange={(e) => setManualInput(e.target.value)}
                onKeyDown={(e) => {
                  if (isImeEnter(e)) {
                    e.preventDefault();
                    handleManualDecode();
                  }
                }}
                aria-label="Enter OEM axle or RPO tow package code"
                classNames={{ input: "text-ink font-mono text-xs", inputWrapper: "bg-surface-deep/70 border-edge-strong" }}
              />
              <Button size="sm" color="secondary" variant="flat" onPress={handleManualDecode} className="font-semibold shrink-0">
                Decode Offline
              </Button>
            </div>
          </div>

          {statusMessage && (
            <div role="status" aria-live="polite" className="text-xs text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-950/40 border border-sky-300 dark:border-sky-800/60 rounded-lg px-3 py-2">
              {statusMessage}
            </div>
          )}

          {scanResult && (
            <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-700/60 rounded-xl p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">✓ Detected Vehicle &amp; Tow Specs</span>
                <Chip size="sm" color="success" variant="flat" className="text-[10px] uppercase">{scanResult.source.replace("_", " ")}</Chip>
              </div>
              <p className="text-sm font-semibold text-ink">{scanResult.summary}</p>
              <div className="flex flex-wrap gap-2 pt-1">
                {detectedBadges.map((b) => (
                  <Chip key={b.label} size="sm" variant="flat" color={b.color}>{b.label}</Chip>
                ))}
              </div>
            </div>
          )}
        </ModalBody>

        <ModalFooter>
          <Button variant="light" color="default" onPress={onClose}>Cancel</Button>
          <Button
            color="success"
            variant="shadow"
            isDisabled={!scanResult}
            onPress={() => {
              if (scanResult) {
                onScanApplied(scanResult);
                onClose();
              }
            }}
            className="font-bold text-slate-950"
          >
            Apply to Vehicle Specs
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
