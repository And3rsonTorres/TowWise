"use client";

import React, { useState, useRef, useEffect } from "react";
import {
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  Button,
  Chip,
  Input,
  Tabs,
  Tab,
  Spinner,
} from "@heroui/react";
import {
  parseStickerText,
  StickerScanResult,
} from "@/app/lib/utils/OemTowCodes";
import QuickGuideButton from "./guides/QuickGuideModal";

export type CameraScanMode = "door_jamb" | "rpo_sticker" | "hardware_check";

interface CameraTowScannerProps {
  isOpen: boolean;
  onClose: () => void;
  vehicleLabel?: string;
  onScanApplied: (result: StickerScanResult) => void;
}

const MODE_INFO: Record<
  CameraScanMode,
  { title: string; guide: string; badge: string }
> = {
  door_jamb: {
    title: "Door-Jamb Sticker & VIN",
    guide:
      "Point at the driver-side B-pillar Tire & Loading sticker (yellow/white) or certification label to capture exact Payload, GVWR, VIN barcode, and AXLE code.",
    badge: "Payload + Axle Code",
  },
  rpo_sticker: {
    title: "RPO / Window Sticker",
    guide:
      "Scan your glovebox RPO/SPID QR code or Monroney window sticker to detect factory Tow Packages (e.g. Ford 53T/53C, GM NHT/Z82, Ram AHC).",
    badge: "Tow Package Codes",
  },
  hardware_check: {
    title: "Hitch & Hardware Photo",
    guide:
      "Take a photo of your rear hitch receiver & 7-pin plug (or dash Trailer Brake Controller) to verify hitch class and factory tow prep.",
    badge: "Visual Inspection",
  },
};

export default function CameraTowScanner({
  isOpen,
  onClose,
  vehicleLabel = "",
  onScanApplied,
}: CameraTowScannerProps) {
  const [scanMode, setScanMode] = useState<CameraScanMode>("door_jamb");
  const [manualInput, setManualInput] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [scanResult, setScanResult] = useState<StickerScanResult | null>(null);
  const [deviceAiAvailable, setDeviceAiAvailable] = useState(false);
  const [barcodeApiAvailable, setBarcodeApiAvailable] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Detect Tier 1 (BarcodeDetector) & Tier 2 (On-Device Browser AI LanguageModel) capabilities
  useEffect(() => {
    if (typeof window === "undefined") return;
    setBarcodeApiAvailable("BarcodeDetector" in window);

    const checkDeviceAi = async () => {
      try {
        const lm = (window as any).LanguageModel;
        if (lm && typeof lm.availability === "function") {
          const avail = await lm.availability({
            expectedInputs: [{ type: "image" }],
          });
          setDeviceAiAvailable(avail === "available" || avail === "readily");
        }
      } catch {
        setDeviceAiAvailable(false);
      }
    };
    checkDeviceAi();
  }, []);

  /**
   * Tier 1: Native Browser BarcodeDetector (100% offline)
   */
  const tryOfflineBarcode = async (
    file: File
  ): Promise<StickerScanResult | null> => {
    if (typeof window === "undefined" || !("BarcodeDetector" in window)) {
      return null;
    }
    try {
      const Detector = (window as any).BarcodeDetector;
      const detector = new Detector({
        formats: ["qr_code", "code_39", "code_128", "pdf417", "data_matrix"],
      });
      const bitmap = await createImageBitmap(file);
      const barcodes = await detector.detect(bitmap);
      bitmap.close?.();

      if (barcodes && barcodes.length > 0) {
        const combinedRaw = barcodes
          .map((b: any) => b.rawValue || "")
          .filter(Boolean)
          .join(" ");
        if (combinedRaw) {
          const parsed = parseStickerText(combinedRaw, "barcode");
          if (parsed.vin || parsed.axleRatio || parsed.towPackageName || parsed.payloadLbs) {
            return parsed;
          }
        }
      }
    } catch {
      // Fallback to next tier
    }
    return null;
  };

  /**
   * Tier 2: On-Device Browser AI (Chrome Built-in LanguageModel multimodal, 100% offline & private)
   */
  const tryOnDeviceAi = async (
    file: File,
    mode: CameraScanMode
  ): Promise<StickerScanResult | null> => {
    if (!deviceAiAvailable || typeof window === "undefined") return null;
    const lm = (window as any).LanguageModel;
    if (!lm || typeof lm.create !== "function") return null;

    let session: any = null;
    try {
      session = await lm.create({
        expectedInputs: [{ type: "image" }, { type: "text" }],
      });
      const prompt =
        mode === "door_jamb"
          ? "Read this vehicle door-jamb sticker. Return compact JSON: {vin, payloadLbs, gvwrLbs, axleCode, axleRatio, summary}."
          : mode === "rpo_sticker"
          ? "Read this vehicle RPO or window sticker. Return compact JSON: {rpoCodes, towPackageName, axleRatio, summary}."
          : "Inspect this vehicle hitch receiver or brake controller. Return compact JSON: {hitchClass, has7Pin, hasBrakeController, summary}.";

      const rawResp = await session.prompt([
        {
          role: "user",
          content: [
            { type: "text", value: prompt },
            { type: "image", value: file },
          ],
        },
      ]);

      const jsonMatch = String(rawResp).match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        const offlineEnriched = parseStickerText(
          `${parsed.vin || ""} ${parsed.axleCode || ""} ${
            Array.isArray(parsed.rpoCodes) ? parsed.rpoCodes.join(" ") : ""
          } ${parsed.axleRatio || ""}`,
          "device_ai"
        );
        return {
          ...offlineEnriched,
          source: "device_ai",
          payloadLbs: parsed.payloadLbs || offlineEnriched.payloadLbs,
          gvwrLbs: parsed.gvwrLbs || offlineEnriched.gvwrLbs,
          towPackageName: parsed.towPackageName || offlineEnriched.towPackageName,
          hitchClass: parsed.hitchClass || undefined,
          has7Pin: typeof parsed.has7Pin === "boolean" ? parsed.has7Pin : undefined,
          hasBrakeController:
            typeof parsed.hasBrakeController === "boolean"
              ? parsed.hasBrakeController
              : offlineEnriched.hasBrakeController,
          confidence: "high",
          summary: parsed.summary || offlineEnriched.summary,
        };
      }
    } catch {
      // Fall through to Tier 3 Cloud Vision
    } finally {
      session?.destroy?.();
    }
    return null;
  };

  /**
   * Tier 3: Cloud Gemini Vision API (/api/vision/tow-package)
   */
  const tryCloudVision = async (
    file: File,
    mode: CameraScanMode
  ): Promise<StickerScanResult | null> => {
    if (typeof navigator !== "undefined" && !navigator.onLine) return null;

    const base64 = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

    const resp = await fetch("/api/vision/tow-package", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        imageBase64: base64,
        mimeType: file.type || "image/jpeg",
        mode,
        vehicleHint: vehicleLabel,
      }),
    });

    if (!resp.ok) return null;
    const data = await resp.json();
    if (data.fallbackToOffline) return null;
    return data as StickerScanResult;
  };

  const handlePhotoSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(URL.createObjectURL(file));
    setIsAnalyzing(true);
    setScanResult(null);

    try {
      // Tier 1: Offline Native Barcode / QR
      setStatusMessage("Tier 1: Checking offline VIN / RPO barcodes...");
      const barcodeRes = await tryOfflineBarcode(file);
      if (barcodeRes) {
        setScanResult(barcodeRes);
        setStatusMessage("Decoded instantaneously offline via native BarcodeDetector.");
        return;
      }

      // Tier 2: On-Device Browser AI
      if (deviceAiAvailable) {
        setStatusMessage("Tier 2: Analyzing photo locally with On-Device Browser AI...");
        const localAiRes = await tryOnDeviceAi(file, scanMode);
        if (localAiRes) {
          setScanResult(localAiRes);
          setStatusMessage("Analyzed 100% privately with On-Device Browser AI.");
          return;
        }
      }

      // Tier 3: Cloud Vision API
      setStatusMessage("Tier 3: Analyzing photo with TowWise Cloud Vision...");
      const cloudRes = await tryCloudVision(file, scanMode);
      if (cloudRes) {
        setScanResult(cloudRes);
        setStatusMessage("Analyzed via Cloud Vision & verified against OEM code database.");
        return;
      }

      setStatusMessage(
        "No barcode detected and Cloud Vision is offline/unconfigured. Type your Door-Jamb Axle Code (e.g. L6) or RPO code (e.g. NHT, 53T) below for instant offline decoding!"
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleManualDecode = () => {
    if (!manualInput.trim()) return;
    const parsed = parseStickerText(manualInput, "manual_code");
    setScanResult(parsed);
    setStatusMessage(
      parsed.matchedCodes.length > 0 || parsed.payloadLbs || parsed.axleRatio
        ? "Decoded offline using TowWise OEM Axle & RPO Dictionary!"
        : "Try entering a known code like Ford 'L6' or '53T', GM 'NHT' or 'GT4', Ram 'DMH', or 'Payload 1650 lbs'."
    );
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="2xl"
      scrollBehavior="inside"
      classNames={{
        base: "bg-slate-900 border border-slate-700 text-white",
        header: "border-b border-slate-800",
        footer: "border-t border-slate-800",
      }}
    >
      <ModalContent>
        <ModalHeader className="flex flex-col gap-1">
          <div className="flex items-center justify-between pr-6">
            <h3 className="text-lg font-bold flex items-center gap-2">
              <span>📷 V3 Tow Package Camera &amp; Code Scanner</span>
            </h3>
            <div className="flex items-center gap-1.5">
              {barcodeApiAvailable && (
                <Chip size="sm" color="success" variant="flat" className="text-[10px]">
                  Offline Barcode
                </Chip>
              )}
              {deviceAiAvailable && (
                <Chip size="sm" color="secondary" variant="flat" className="text-[10px]">
                  On-Device AI Ready
                </Chip>
              )}
            </div>
          </div>
          <p className="text-xs font-normal text-slate-400">
            Automatically pinpoint your exact tow package, axle ratio, and door-jamb payload
            {vehicleLabel ? ` for ${vehicleLabel}` : ""}.
          </p>
        </ModalHeader>

        <ModalBody className="gap-4 py-4">
          {/* 3 Guided Scan Modes */}
          <Tabs
            selectedKey={scanMode}
            onSelectionChange={(k) => setScanMode(k as CameraScanMode)}
            color="primary"
            variant="bordered"
            size="sm"
            classNames={{
              tabList: "w-full bg-slate-950/70 border-slate-800",
              tabContent: "text-xs font-semibold",
            }}
          >
            <Tab key="door_jamb" title="1. Door-Jamb Sticker" />
            <Tab key="rpo_sticker" title="2. RPO / Window Sticker" />
            <Tab key="hardware_check" title="3. Hitch & Hardware" />
          </Tabs>

          {/* Active Mode Guide + Camera Upload Trigger */}
          <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-bold text-white">
                {MODE_INFO[scanMode].title}
              </span>
              <div className="flex items-center gap-2">
                <QuickGuideButton guideId="sticker-scan" label="Where to find labels" compact />
                <Chip size="sm" color="primary" variant="flat" className="text-[11px] font-semibold">
                  {MODE_INFO[scanMode].badge}
                </Chip>
              </div>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              {MODE_INFO[scanMode].guide}
            </p>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handlePhotoSelected}
              className="hidden"
              aria-label="Capture or upload vehicle sticker or hitch photo"
            />

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Button
                color="primary"
                variant="shadow"
                size="sm"
                isDisabled={isAnalyzing}
                onPress={() => fileInputRef.current?.click()}
                className="font-semibold"
              >
                {isAnalyzing ? (
                  <>
                    <Spinner size="sm" color="current" /> Analyzing...
                  </>
                ) : (
                  "📸 Take Photo / Upload Image"
                )}
              </Button>
              <span className="text-[11px] text-slate-400">
                3-Tier Engine: Offline Barcode → On-Device AI → Cloud Vision
              </span>
            </div>

            {previewUrl && (
              <div className="mt-2 rounded-lg overflow-hidden border border-slate-800 max-h-40 flex justify-center bg-black">
                <img
                  src={previewUrl}
                  alt="Captured sticker or hitch preview"
                  className="max-h-40 object-contain"
                />
              </div>
            )}
          </div>

          {/* Offline Quick OEM Code / Sticker Text Entry */}
          <div className="bg-slate-800/40 border border-slate-700/70 rounded-xl p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                ⚡ Instant 100% Offline Code Lookup
              </span>
              <span className="text-[11px] text-slate-400">
                Ford • GM • Ram • Toyota
              </span>
            </div>
            <div className="flex gap-2">
              <Input
                size="sm"
                placeholder="e.g. L6 53T, NHT GT4, DMH, or Payload 1650 lbs"
                value={manualInput}
                onChange={(e) => setManualInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
                    handleManualDecode();
                  }
                }}
                aria-label="Enter OEM axle or RPO tow package code"
                classNames={{
                  input: "text-white font-mono text-xs",
                  inputWrapper: "bg-slate-950/70 border-slate-700",
                }}
              />
              <Button
                size="sm"
                color="secondary"
                variant="flat"
                onPress={handleManualDecode}
                className="font-semibold shrink-0"
              >
                Decode Offline
              </Button>
            </div>
          </div>

          {/* Status & Parsed Result Card */}
          {statusMessage && (
            <div
              role="status"
              aria-live="polite"
              className="text-xs text-sky-300 bg-sky-950/40 border border-sky-800/60 rounded-lg px-3 py-2"
            >
              {statusMessage}
            </div>
          )}

          {scanResult && (
            <div className="bg-emerald-950/30 border border-emerald-700/60 rounded-xl p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                  ✓ Detected Vehicle &amp; Tow Specs
                </span>
                <Chip size="sm" color="success" variant="flat" className="text-[10px] uppercase">
                  {scanResult.source.replace("_", " ")}
                </Chip>
              </div>
              <p className="text-sm font-semibold text-white">{scanResult.summary}</p>
              <div className="flex flex-wrap gap-2 pt-1">
                {scanResult.axleRatio && (
                  <Chip size="sm" variant="flat" color="warning">
                    Axle: {scanResult.axleRatio}
                  </Chip>
                )}
                {scanResult.towPackageName && (
                  <Chip size="sm" variant="flat" color="primary">
                    Package: {scanResult.towPackageName}
                  </Chip>
                )}
                {scanResult.payloadLbs && (
                  <Chip size="sm" variant="flat" color="success">
                    Door-Jamb Payload: {scanResult.payloadLbs.toLocaleString()} lbs
                  </Chip>
                )}
                {scanResult.hitchClass && (
                  <Chip size="sm" variant="flat" color="secondary">
                    Hitch: {scanResult.hitchClass}
                  </Chip>
                )}
                {scanResult.hasBrakeController && (
                  <Chip size="sm" variant="flat" color="success">
                    ✓ Brake Controller
                  </Chip>
                )}
              </div>
            </div>
          )}
        </ModalBody>

        <ModalFooter>
          <Button variant="light" color="default" onPress={onClose}>
            Cancel
          </Button>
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
