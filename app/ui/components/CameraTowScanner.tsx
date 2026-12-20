"use client";

import React, { useState, useRef, useEffect, useSyncExternalStore } from "react";
import { Modal, ModalContent, ModalHeader, ModalBody, ModalFooter, Button, Chip, Input, Tabs, Tab, Spinner } from "@heroui/react";
import { parseStickerText, StickerScanResult } from "@/app/lib/utils/OemTowCodes";
import QuickGuideButton from "./guides/QuickGuideModal";
import { isImeEnter } from "../primitives/hooks";
import { DARK_MODAL_CLASSES, ChipTone } from "../primitives/TelemetryPrimitives";
import { TowIcon } from "../primitives/TowIcons";
import type { VisionScanMode } from "@/app/lib/utils/Validations";
import { useLocale, type MessageKey } from "@/app/lib/i18n";

export type CameraScanMode = VisionScanMode;

interface CameraTowScannerProps {
  isOpen: boolean;
  onClose: () => void;
  vehicleLabel?: string;
  onScanApplied: (result: StickerScanResult) => void;
}

const MODE_INFO: Record<CameraScanMode, { tabKey: MessageKey; titleKey: MessageKey; guideKey: MessageKey; badgeKey: MessageKey; prompt: string }> = {
  door_jamb: {
    tabKey: "scan.door_jamb.tab",
    titleKey: "scan.door_jamb.title",
    guideKey: "scan.door_jamb.guide",
    badgeKey: "scan.door_jamb.badge",
    prompt: "Read this vehicle door-jamb sticker. Return compact JSON: {vin, payloadLbs, gvwrLbs, axleCode, axleRatio, summary}.",
  },
  rpo_sticker: {
    tabKey: "scan.rpo_sticker.tab",
    titleKey: "scan.rpo_sticker.title",
    guideKey: "scan.rpo_sticker.guide",
    badgeKey: "scan.rpo_sticker.badge",
    prompt: "Read this vehicle RPO or window sticker. Return compact JSON: {rpoCodes, towPackageName, axleRatio, summary}.",
  },
  hardware_check: {
    tabKey: "scan.hardware_check.tab",
    titleKey: "scan.hardware_check.title",
    guideKey: "scan.hardware_check.guide",
    badgeKey: "scan.hardware_check.badge",
    prompt: "Inspect this vehicle hitch receiver or brake controller. Return compact JSON: {hitchClass, has7Pin, hasBrakeController, summary}.",
  },
};

const SOURCE_KEY: Record<StickerScanResult["source"], MessageKey> = {
  barcode: "scan.source.barcode",
  device_ai: "scan.source.device_ai",
  cloud_vision: "scan.source.cloud_vision",
  manual_code: "scan.source.manual_code",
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

const emptySubscribe = () => () => {};

export default function CameraTowScanner({ isOpen, onClose, vehicleLabel = "", onScanApplied }: CameraTowScannerProps) {
  const { t } = useLocale();
  const [scanMode, setScanMode] = useState<CameraScanMode>("door_jamb");
  const [manualInput, setManualInput] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [scanResult, setScanResult] = useState<StickerScanResult | null>(null);
  const [deviceAiAvailable, setDeviceAiAvailable] = useState(false);
  const barcodeApiAvailable = useSyncExternalStore(
    emptySubscribe,
    () => typeof window !== "undefined" && "BarcodeDetector" in window,
    () => false
  );
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    let cancelled = false;
    (async () => {
      try {
        const lm = (window as any).LanguageModel;
        const avail = await lm?.availability?.({ expectedInputs: [{ type: "image" }] });
        if (!cancelled) setDeviceAiAvailable(avail === "available" || avail === "readily");
      } catch {
        if (!cancelled) setDeviceAiAvailable(false);
      }
    })();
    return () => {
      cancelled = true;
    };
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
      { enabled: true, msg: t("scan.tier1Msg"), ok: t("scan.tier1Ok"), run: () => tryOfflineBarcode(file) },
      { enabled: deviceAiAvailable, msg: t("scan.tier2Msg"), ok: t("scan.tier2Ok"), run: () => tryOnDeviceAi(file, scanMode) },
      { enabled: true, msg: t("scan.tier3Msg"), ok: t("scan.tier3Ok"), run: () => tryCloudVision(file, scanMode) },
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
      setStatusMessage(t("scan.tierNone"));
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
        ? t("scan.manualOk")
        : t("scan.manualHint")
    );
  };

  const detectedBadges: { label: string; color: ChipTone }[] = scanResult
    ? [
        scanResult.axleRatio && { label: t("scan.badgeAxle", { val: scanResult.axleRatio }), color: "warning" as ChipTone },
        scanResult.towPackageName && { label: t("scan.badgePackage", { val: scanResult.towPackageName }), color: "primary" as ChipTone },
        scanResult.payloadLbs && { label: t("scan.badgePayload", { lbs: scanResult.payloadLbs.toLocaleString() }), color: "success" as ChipTone },
        scanResult.hitchClass && { label: t("scan.badgeHitch", { val: scanResult.hitchClass }), color: "secondary" as ChipTone },
        scanResult.hasBrakeController && { label: t("scan.badgeBrakeCtrl"), color: "success" as ChipTone },
      ].filter((x): x is { label: string; color: ChipTone } => Boolean(x))
    : [];

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="2xl" scrollBehavior="inside" classNames={DARK_MODAL_CLASSES}>
      <ModalContent>
        <ModalHeader className="flex flex-col gap-1">
          <div className="flex items-center justify-between pr-6">
            <h3 className="text-lg font-bold flex items-center gap-2">
              <TowIcon name="camera" size={20} className="text-accent" />
              <span>{t("scan.title")}</span>
            </h3>
            <div className="flex items-center gap-1.5">
              {barcodeApiAvailable && <Chip size="sm" color="success" variant="flat" className="text-[10px]">{t("scan.badgeBarcode")}</Chip>}
              {deviceAiAvailable && <Chip size="sm" color="secondary" variant="flat" className="text-[10px]">{t("scan.badgeDeviceAi")}</Chip>}
            </div>
          </div>
          <p className="text-xs font-normal text-ink-subtle">
            {vehicleLabel ? t("scan.subtitleFor", { vehicle: vehicleLabel }) : t("scan.subtitle")}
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
              <Tab key={k} title={t(MODE_INFO[k].tabKey)} />
            ))}
          </Tabs>

          <div className="bg-surface-deep/70 border border-edge rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-bold text-ink">{t(MODE_INFO[scanMode].titleKey)}</span>
              <div className="flex items-center gap-2">
                <QuickGuideButton guideId="sticker-scan" label={t("scan.whereLabels")} compact />
                <Chip size="sm" color="primary" variant="flat" className="text-[11px] font-semibold">{t(MODE_INFO[scanMode].badgeKey)}</Chip>
              </div>
            </div>
            <p className="text-xs text-ink-muted leading-relaxed">{t(MODE_INFO[scanMode].guideKey)}</p>

            <input ref={fileInputRef} type="file" accept="image/*" capture="environment" onChange={handlePhotoSelected} className="hidden" aria-label={t("scan.inputAria")} />

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Button color="primary" radius="full" variant="shadow" size="sm" isDisabled={isAnalyzing} onPress={() => fileInputRef.current?.click()} startContent={!isAnalyzing ? <TowIcon name="camera" size={14} duotone={false} /> : undefined} className="rounded-full font-semibold text-white dark:text-slate-950">
                {isAnalyzing ? <><Spinner size="sm" color="current" /> {t("scan.analyzing")}</> : t("scan.takePhoto")}
              </Button>
              <span className="text-[11px] text-ink-subtle">{t("scan.tiersNote")}</span>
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
              <span className="text-xs font-bold uppercase tracking-wider text-ink-muted inline-flex items-center gap-1.5">
                <TowIcon name="bolt" size={14} className="text-accent" />
                <span>{t("scan.manualHeading")}</span>
              </span>
              <span className="text-[11px] text-ink-subtle">{t("scan.manualMakes")}</span>
            </div>
            <div className="flex gap-2">
              <Input
                size="sm"
                placeholder={t("scan.manualPlaceholder")}
                value={manualInput}
                onChange={(e) => setManualInput(e.target.value)}
                onKeyDown={(e) => {
                  if (isImeEnter(e)) {
                    e.preventDefault();
                    handleManualDecode();
                  }
                }}
                aria-label={t("scan.manualAria")}
                classNames={{ input: "text-ink font-mono text-xs", inputWrapper: "bg-surface-deep/70 border-edge-strong" }}
              />
              <Button
                size="sm"
                color="primary"
                variant="flat"
                onPress={handleManualDecode}
                className="font-semibold shrink-0 bg-teal-50 dark:bg-teal-950/70 text-accent border border-teal-400/80 dark:border-teal-600"
              >
                {t("scan.decodeOffline")}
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
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">{t("scan.detectedHeader")}</span>
                <Chip size="sm" color="success" variant="flat" className="text-[10px] uppercase">{t(SOURCE_KEY[scanResult.source])}</Chip>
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
          <Button variant="light" color="default" onPress={onClose}>{t("scan.cancel")}</Button>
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
            {t("scan.apply")}
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
