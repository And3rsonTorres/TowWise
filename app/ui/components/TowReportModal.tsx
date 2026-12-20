"use client";
import React from "react";
import { Modal, ModalContent, ModalHeader, ModalBody, ModalFooter, Button, Chip, Divider } from "@heroui/react";
import type { Trim, Vehicles } from "@/app/lib/Types";
import { DARK_MODAL_CLASSES, MetricTile } from "../primitives/TelemetryPrimitives";
import { TowIcon } from "../primitives/TowIcons";
import { formatWeight } from "../primitives/hooks";
import { useLocale, type MessageKey } from "@/app/lib/i18n";

const CHECKLIST_KEYS: MessageKey[] = [
  "rep.chk1",
  "rep.chk2",
  "rep.chk3",
  "rep.chk4",
  "rep.chk5",
  "rep.chk6",
  "rep.chk7",
];

export default function TowReportModal({
  isOpen,
  onClose,
  vehicle,
  selectedTrim,
  activeCapacity,
  trailerWeight,
  unit = "lbs",
}: {
  isOpen: boolean;
  onClose: () => void;
  vehicle: Vehicles;
  selectedTrim?: Trim | null;
  activeCapacity?: number;
  trailerWeight: number;
  unit?: "lbs" | "kg";
}) {
  const { locale, t } = useLocale();
  const trim = selectedTrim || vehicle.Trim?.[0];
  const maxTow = activeCapacity ?? trim?.["Max Towing Capacity"] ?? 0;
  const safety80 = Math.round(maxTow * 0.8);
  const tongue12 = Math.round(trailerWeight * 0.12);
  const utilization = maxTow > 0 ? Math.round((trailerWeight / maxTow) * 100) : trailerWeight > 0 ? 100 : 0;
  const isSafe = maxTow > 0 && trailerWeight <= safety80;
  const isCaution = maxTow > 0 && trailerWeight > safety80 && trailerWeight <= maxTow;
  const formattedDate = new Date().toLocaleDateString(locale === "es" ? "es-MX" : "en-US");
  const fmt = (lbs: number) => formatWeight(lbs, unit);

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="3xl" scrollBehavior="inside" classNames={DARK_MODAL_CLASSES}>
      <ModalContent>
        <ModalHeader className="flex justify-between items-center pr-8">
          <div>
            <h3 className="text-xl font-bold flex items-center gap-2.5">
              <TowIcon name="document" size={20} className="text-accent" />
              <span>{t("rep.title")}</span>
            </h3>
            <p className="text-xs text-ink-subtle font-normal mt-0.5">{t("rep.subtitle")}</p>
          </div>
          <Chip color={isSafe ? "success" : isCaution ? "warning" : "danger"} variant="flat">
            {isSafe ? t("rep.statusSafe") : isCaution ? t("rep.statusCaution") : t("rep.statusOverloaded")}
          </Chip>
        </ModalHeader>

        <ModalBody className="py-4 space-y-4" id="tow-certificate">
          <div className="hidden print:block text-center border-b pb-4 mb-4">
            <h1 className="text-2xl font-black text-black">{t("rep.printHeading")}</h1>
            <p className="text-sm text-gray-600">{t("rep.generatedOn", { date: formattedDate })}</p>
          </div>

          <div className="p-4 bg-surface-raised/60 rounded-xl border border-edge-strong/60">
            <h4 className="text-xs uppercase tracking-wider text-ink-subtle font-bold mb-2">{t("rep.specHeader")}</h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
              {[
                [t("rep.vehicleLbl"), `${vehicle.Year} ${vehicle.Make} ${vehicle.Model}`, true],
                [t("rep.trimLbl"), trim?.TrimName || t("cmp.std"), true],
                [t("rep.engineLbl"), trim?.Engine || t("cmp.stdSpec"), false],
                [t("rep.driveLbl"), trim?.Drivetrain || t("cmp.std"), false],
              ].map(([lbl, val, bold]) => (
                <div key={String(lbl)}>
                  <span className="text-xs text-ink-subtle block">{lbl}</span>
                  {bold ? <strong className="text-ink">{val}</strong> : <span className="text-ink-muted">{val}</span>}
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <MetricTile align="center" tone="dark" label={t("rep.maxRated")} value={fmt(maxTow)} valueClass="text-teal-700 dark:text-teal-400" />
            <MetricTile align="center" tone="dark" label={t("rep.safe80")} value={fmt(safety80)} valueClass="text-emerald-700 dark:text-emerald-400" />
            <MetricTile align="center" tone="dark" label={t("rep.loadedWt")} value={fmt(trailerWeight)} valueClass="text-sky-700 dark:text-sky-400" />
            <MetricTile align="center" tone="dark" label={t("rep.targetTw")} value={`~${fmt(tongue12)}`} valueClass="text-teal-700 dark:text-teal-300" />
          </div>

          <div className={`p-4 rounded-xl border ${isSafe ? "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800" : isCaution ? "bg-orange-50 dark:bg-orange-950/30 border-orange-300 dark:border-orange-700/70" : "bg-rose-50 dark:bg-rose-950/30 border-rose-300 dark:border-rose-800"}`}>
            <h4 className={`text-sm font-bold mb-1 flex items-center gap-2 ${isSafe ? "text-emerald-800 dark:text-emerald-300" : isCaution ? "text-orange-800 dark:text-orange-300" : "text-rose-800 dark:text-rose-300"}`}>
              <TowIcon name={isSafe ? "checkCircle" : isCaution ? "alert" : "xCircle"} size={17} />
              <span>{isSafe ? t("rep.bannerSafe") : isCaution ? t("rep.bannerCaution") : t("rep.bannerOverloaded")}</span>
            </h4>
            <p className="text-xs text-ink-muted leading-relaxed">
              {t("rep.utilIntro")} <strong>{utilization}%</strong> {t("rep.utilSuffix")}{" "}
              {isSafe ? t("rep.utilSafeExtra") : t("rep.utilWarnExtra")}
            </p>
          </div>

          <Divider className="my-2 bg-surface-raised" />

          <div>
            <h4 className="text-xs uppercase font-bold tracking-wider text-ink-subtle mb-2">{t("rep.checklistTitle")}</h4>
            <ul className="text-xs space-y-1.5 text-ink-muted list-disc list-inside">
              {CHECKLIST_KEYS.map((key) => <li key={key}>{t(key)}</li>)}
            </ul>
          </div>

          <p className="text-xs text-ink-subtle italic pt-2">
            {t("rep.disclaimer")}
          </p>
        </ModalBody>

        <ModalFooter className="flex justify-between items-center">
          <Button variant="flat" color="default" radius="full" onPress={onClose} size="sm" className="rounded-full font-semibold text-ink bg-surface-raised border border-edge-strong">{t("rep.close")}</Button>
          <Button color="primary" radius="full" onPress={() => window.print()} size="sm" className="rounded-full font-bold px-4 text-white dark:text-slate-950" startContent={<TowIcon name="printer" size={15} duotone={false} />}>{t("rep.printBtn")}</Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
