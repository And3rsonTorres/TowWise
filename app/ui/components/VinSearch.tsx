"use client";
import React, { useState } from "react";
import dynamic from "next/dynamic";
import { Input, Button, Card, CardBody, Chip, Spinner } from "@heroui/react";
import { Vehicles } from "@/app/lib/Types";
import { decodeVinLocally, VALID_VIN_REGEX } from "@/app/lib/nhtsa/localVpicDatabase";
import { isImeEnter } from "../primitives/hooks";
import { TowIcon } from "../primitives/TowIcons";
import { useLocale, type MessageKey } from "@/app/lib/i18n";

const TowingTable = dynamic(() => import("./TowingTables"));

interface DecodedVin {
  year: number;
  make: string;
  model: string;
  trim?: string;
  engine: string;
  driveType: string;
  gvwr: string;
  bodyClass: string;
  country?: string;
  source?: string;
  wmiMatched?: boolean;
  modelMatched?: boolean;
  checkDigitValid?: boolean;
}

const SAMPLE_VINS = [
  { label: "2021 Ford F-150 (Truck)", vin: "1FTFW1ED4MFB12345" },
  { label: "2022 Chevy Tahoe (SUV)", vin: "1GNSKCKC4NR198273" },
  { label: "2023 Toyota Corolla (Small Car)", vin: "2T1BURHE5PC123456" },
  { label: "2022 Honda Civic (Small Car)", vin: "19XFL1H78NE098765" },
  { label: "2023 Tesla Model 3 (EV)", vin: "5YJ3E1EB8PF123456" },
];

const VIN_ORIGINS: Record<string, { key: MessageKey; code: string }> = {
  "1": { key: "vin.country.us", code: "US" },
  "4": { key: "vin.country.us", code: "US" },
  "5": { key: "vin.country.us", code: "US" },
  "7": { key: "vin.country.us", code: "US" },
  "2": { key: "vin.country.ca", code: "CA" },
  "3": { key: "vin.country.mx", code: "MX" },
  J: { key: "vin.country.jp", code: "JP" },
  K: { key: "vin.country.kr", code: "KR" },
  S: { key: "vin.country.uk", code: "UK" },
  W: { key: "vin.country.de", code: "DE" },
  V: { key: "vin.country.de", code: "EU" },
};

const VIN_SEGMENTS: { key: MessageKey; slice: [number, number]; box: string; lbl: string; val: string }[] = [
  { key: "vin.wmi", slice: [0, 3], box: "bg-blue-50 dark:bg-blue-950/40 border-blue-300 dark:border-blue-800/40", lbl: "text-blue-700 dark:text-blue-300", val: "text-blue-700 dark:text-blue-200" },
  { key: "vin.vds", slice: [3, 8], box: "bg-purple-50 dark:bg-purple-950/40 border-purple-300 dark:border-purple-800/40", lbl: "text-purple-700 dark:text-purple-300", val: "text-purple-700 dark:text-purple-200" },
  { key: "vin.checkYear", slice: [8, 10], box: "bg-sky-50 dark:bg-sky-950/40 border-sky-300 dark:border-sky-800/40", lbl: "text-sky-700 dark:text-sky-300", val: "text-sky-700 dark:text-sky-200" },
  { key: "vin.vis", slice: [10, 17], box: "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800/40", lbl: "text-emerald-700 dark:text-emerald-300", val: "text-emerald-700 dark:text-emerald-200" },
] as const;

interface VinSearchProps {
  onVehicleSelected?: (vehicle: Vehicles) => void;
}

async function decodeOfflineFallback(q: string): Promise<{ decoded: DecodedVin; matchedVehicle: Vehicles | null } | null> {
  const local = decodeVinLocally(q);
  if (!local) return null;
  let matchedVehicle: Vehicles | null = null;
  if (local.wmiMatched && local.modelMatched) {
    try {
      const mod = await import("@/app/lib/data/vehicleData");
      matchedVehicle =
        mod.SERVERLESS_VEHICLES.find(
          (v) =>
            v.Year === local.year &&
            v.Make.toLowerCase() === local.make.toLowerCase() &&
            v.Model.toLowerCase() === local.model.toLowerCase()
        ) ?? null;
    } catch {
      /* offline catalog chunk unavailable */
    }
  }
  return { decoded: local, matchedVehicle };
}

export default function VinSearch({ onVehicleSelected }: VinSearchProps) {
  const { t } = useLocale();
  const [vin, setVin] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [decodedData, setDecodedData] = useState<DecodedVin | null>(null);
  const [matchedVehicle, setMatchedVehicle] = useState<Vehicles | null>(null);

  const applyResult = (decoded: DecodedVin, matched: Vehicles | null) => {
    setDecodedData(decoded);
    if (matched) {
      setMatchedVehicle(matched);
      onVehicleSelected?.(matched);
      if (typeof window !== "undefined") {
        const p = new URLSearchParams({
          year: String(matched.Year),
          make: matched.Make,
          model: matched.Model,
        });
        window.history.replaceState({}, "", `${window.location.pathname}?${p.toString()}`);
      }
    }
  };

  const handleDecode = async (targetVin?: string) => {
    const q = (targetVin ?? vin).trim().toUpperCase();
    // Always clear stale decoded results before validation so invalid inputs never leave old vehicles visible
    setDecodedData(null);
    setMatchedVehicle(null);

    if (!q) return setError(t("vin.errEmpty"));
    if (q.length !== 17) return setError(t("vin.errLength", { n: q.length }));
    if (/[IOQ]/i.test(q)) return setError(t("vin.errIoq"));
    if (!VALID_VIN_REGEX.test(q)) return setError(t("vin.errFailed"));

    setError(null);
    setLoading(true);
    try {
      // True 100% offline path when device has no network connection
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        const offline = await decodeOfflineFallback(q);
        if (offline) {
          applyResult(offline.decoded, offline.matchedVehicle);
          return;
        }
      }

      const response = await fetch(`/api/vin?vin=${encodeURIComponent(q)}`);
      if (response.status === 503) {
        const offline = await decodeOfflineFallback(q);
        if (offline) {
          applyResult(offline.decoded, offline.matchedVehicle);
          return;
        }
      }

      const data = await response.json();
      if (!response.ok) return setError(data.error || t("vin.errFailed"));
      applyResult(data.decoded, data.matchedVehicle ?? null);
    } catch {
      const offline = await decodeOfflineFallback(q);
      if (offline) {
        applyResult(offline.decoded, offline.matchedVehicle);
      } else {
        setError(t("vin.errNetwork"));
      }
    } finally {
      setLoading(false);
    }
  };

  const handlePasteClipboard = async () => {
    try {
      const text = await navigator.clipboard?.readText();
      const cleaned = (text || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 17);
      if (!cleaned) return;
      setVin(cleaned);
      if (error) setError(null);
      if (cleaned.length === 17) handleDecode(cleaned);
    } catch {}
  };

  const country = vin ? VIN_ORIGINS[vin[0]] ?? null : null;
  const isVerifiedMatch = Boolean(decodedData?.wmiMatched && decodedData?.modelMatched);
  const canDecode = vin.length === 17 && !/[IOQ]/i.test(vin) && !loading;

  return (
    <div className="w-full">
      <Card className="bg-surface border border-edge shadow-md p-4 sm:p-6 mb-6 rounded-2xl">
        <CardBody className="gap-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-ink flex items-center gap-2.5">
                <TowIcon name="vin" size={20} className="text-accent" />
                <span>{t("vin.title")}</span>
              </h2>
              <p className="text-sm text-ink-muted mt-1">
                {t("vin.subtitle")}
              </p>
            </div>
            <Chip
              color="success"
              variant="flat"
              size="sm"
              startContent={<TowIcon name="bolt" size={13} className="ml-1" />}
              className="self-start sm:self-auto font-semibold"
            >
              {t("vin.offlineBadge")}
            </Chip>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="vin-search-input" className="block text-xs font-semibold text-ink-muted">
              {t("vin.label")}
            </label>
            <div className="flex flex-col sm:flex-row sm:items-start gap-3">
              <div className="flex-1 min-w-0">
                <Input
                  id="vin-search-input"
                  type="text"
                  aria-label={t("vin.label")}
                  placeholder="e.g. 1FTFW1ED4MFB12345"
                  value={vin}
                  onChange={(e) => {
                    setVin(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 17));
                    if (error) setError(null);
                  }}
                  onKeyDown={(e) => {
                    if (isImeEnter(e)) {
                      e.preventDefault();
                      handleDecode();
                    }
                  }}
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck="false"
                  variant="bordered"
                  color={error ? "danger" : canDecode ? "success" : "primary"}
                  isInvalid={!!error}
                  errorMessage={error || undefined}
                  className="w-full font-mono tracking-wider text-base"
                  maxLength={17}
                  endContent={
                    vin.length > 0 ? (
                      <Chip size="sm" variant="flat" color={canDecode ? "success" : "default"} className="font-mono text-xs font-semibold shrink-0 rounded-full">
                        {vin.length}/17
                      </Chip>
                    ) : null
                  }
                  classNames={{
                    input: "bg-transparent text-ink font-mono tracking-wider text-base font-semibold placeholder:text-ink-subtle",
                    inputWrapper: "bg-surface-deep border-edge-strong data-[hover=true]:border-primary group-data-[focus=true]:border-primary rounded-2xl min-h-[48px] px-3.5",
                    errorMessage: "aria-live-polite",
                  }}
                />
              </div>

              <Button
                color="default"
                variant="flat"
                size="lg"
                radius="full"
                startContent={<TowIcon name="clipboard" size={16} />}
                onPress={handlePasteClipboard}
                className="rounded-full px-5 font-semibold h-[48px] text-ink bg-surface-raised border border-edge-strong hover:border-primary shrink-0"
                title={t("vin.pasteTitle")}
              >
                {t("vin.paste")}
              </Button>
              <Button
                color="primary"
                size="lg"
                radius="full"
                variant="shadow"
                onPress={() => handleDecode()}
                isDisabled={!canDecode}
                className="rounded-full px-8 font-bold h-[48px] text-white dark:text-slate-950 shrink-0"
              >
                {loading ? <Spinner size="sm" color="current" /> : t("vin.decode")}
              </Button>
            </div>
          </div>

          {vin.length >= 3 && (
            <div className="p-3 bg-surface-deep rounded-2xl border border-edge text-xs">
              <div className="text-ink-muted font-semibold mb-1.5 flex items-center justify-between">
                <span>{t("vin.breakdown")}</span>
                {country && (
                  <span className="text-ink-muted inline-flex items-center gap-1.5">
                    <span className="font-mono text-[11px] font-bold px-1.5 py-0.5 rounded bg-surface-raised border border-edge-strong text-ink">{country.code}</span>
                    {t("vin.origin")} <strong>{t(country.key)}</strong>
                  </span>
                )}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-center">
                {VIN_SEGMENTS.map((seg) => (
                  <div key={seg.key} className={`p-1.5 border rounded-xl ${seg.box}`}>
                    <span className={`block text-[11px] uppercase font-semibold ${seg.lbl}`}>{t(seg.key)}</span>
                    <span className={`font-bold ${seg.val}`}>{vin.slice(seg.slice[0], seg.slice[1]) || "..."}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-ink-muted">
            <span className="font-semibold">{t("vin.samples")}</span>
            {SAMPLE_VINS.map((s) => (
              <Button
                key={s.vin}
                size="sm"
                radius="full"
                variant="flat"
                className="rounded-full bg-surface-raised hover:border-primary text-ink border border-edge-strong text-xs h-8 px-3.5 font-medium"
                onPress={() => { setVin(s.vin); handleDecode(s.vin); }}
              >
                {s.label}
              </Button>
            ))}
          </div>

          {decodedData && (
            <div className="mt-4 p-5 rounded-2xl bg-surface-raised border border-edge-strong space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-edge-strong pb-3">
                <div>
                  <span className="text-xs text-ink-muted uppercase font-bold tracking-wider">{t("vin.decodedHeading")}</span>
                  <h3 className="text-xl sm:text-2xl font-extrabold text-ink">{decodedData.year} {decodedData.make} {decodedData.model}</h3>
                  {decodedData.trim && <span className="text-sm text-ink-muted">{decodedData.trim}</span>}
                </div>
                <Chip color={isVerifiedMatch ? "success" : "warning"} variant="flat" size="sm" className="font-semibold">
                  {isVerifiedMatch ? t("vin.nhtsaVerified") : t("vin.partialMatch")}
                </Chip>
              </div>
              {!isVerifiedMatch && (
                <div role="alert" className="p-3 rounded-xl bg-orange-50 dark:bg-orange-950/50 border border-orange-400 dark:border-orange-700 text-xs text-orange-900 dark:text-orange-200 font-medium">
                  {t("vin.partialWarn")}
                </div>
              )}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
                {[
                  [t("vin.engine"), decodedData.engine, false],
                  [t("vin.drivetrain"), decodedData.driveType, false],
                  [t("vin.bodyClass"), decodedData.bodyClass, false],
                  [t("vin.gvwrClass"), decodedData.gvwr, true],
                ].map(([label, val, small]) => (
                  <div key={String(label)}>
                    <span className="text-xs text-ink-muted block font-medium">{label}</span>
                    <span className={`font-semibold text-ink ${small ? "text-xs" : ""}`}>{val || "N/A"}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardBody>
      </Card>

      {matchedVehicle && <div className="mt-6"><TowingTable vehicle={matchedVehicle} /></div>}
    </div>
  );
}
