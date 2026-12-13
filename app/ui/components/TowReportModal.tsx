"use client";
import React from "react";
import { Modal, ModalContent, ModalHeader, ModalBody, ModalFooter, Button, Chip, Divider } from "@heroui/react";
import { Vehicles } from "@/app/lib/Types";
import { DARK_MODAL_CLASSES, MetricTile } from "../primitives/TelemetryPrimitives";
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
  trailerWeight,
}: {
  isOpen: boolean;
  onClose: () => void;
  vehicle: Vehicles;
  trailerWeight: number;
}) {
  const { locale, t } = useLocale();
  const trim = vehicle.Trim?.[0];
  const maxTow = trim?.["Max Towing Capacity"] || 0;
  const safety80 = Math.round(maxTow * 0.8);
  const tongue12 = Math.round(trailerWeight * 0.12);
  const utilization = maxTow > 0 ? Math.round((trailerWeight / maxTow) * 100) : 0;
  const isSafe = trailerWeight <= safety80;
  const isCaution = trailerWeight > safety80 && trailerWeight <= maxTow;
  const formattedDate = new Date().toLocaleDateString(locale === "es" ? "es-MX" : "en-US");

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="3xl" scrollBehavior="inside" classNames={DARK_MODAL_CLASSES}>
      <ModalContent>
        <ModalHeader className="flex justify-between items-center pr-8">
          <div>
            <h3 className="text-xl font-bold">📄 {t("rep.title")}</h3>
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
            <MetricTile align="center" tone="dark" label={t("rep.maxRated")} value={`${maxTow.toLocaleString()} lbs`} valueClass="text-teal-700 dark:text-teal-400" />
            <MetricTile align="center" tone="dark" label={t("rep.safe80")} value={`${safety80.toLocaleString()} lbs`} valueClass="text-emerald-700 dark:text-emerald-400" />
            <MetricTile align="center" tone="dark" label={t("rep.loadedWt")} value={`${trailerWeight.toLocaleString()} lbs`} valueClass="text-sky-700 dark:text-sky-400" />
            <MetricTile align="center" tone="dark" label={t("rep.targetTw")} value={`~${tongue12.toLocaleString()} lbs`} valueClass="text-teal-700 dark:text-teal-300" />
          </div>

          <div className={`p-4 rounded-xl border ${isSafe ? "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800" : isCaution ? "bg-orange-50 dark:bg-orange-950/30 border-orange-300 dark:border-orange-700/70" : "bg-rose-50 dark:bg-rose-950/30 border-rose-300 dark:border-rose-800"}`}>
            <h4 className="text-sm font-bold mb-1">
              {isSafe ? t("rep.bannerSafe") : isCaution ? t("rep.bannerCaution") : t("rep.bannerOverloaded")}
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
          <Button variant="flat" color="default" radius="lg" onPress={onClose} size="sm" className="font-semibold text-ink bg-surface-raised border border-edge-strong">{t("rep.close")}</Button>
          <Button color="primary" radius="full" onPress={() => window.print()} size="sm" className="font-bold px-4" startContent={<span>🖨️</span>}>{t("rep.printBtn")}</Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
