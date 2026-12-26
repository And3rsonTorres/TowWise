"use client";
import React from "react";
import Link from "next/link";
import { Modal, ModalContent, ModalHeader, ModalBody, ModalFooter, Button, Chip } from "@heroui/react";
import { Vehicles } from "@/app/lib/Types";
import { getHitchClass, estimateVehiclePayload } from "@/app/lib/utils/TowCalculations";
import { comparePagePath } from "@/app/lib/utils/VehicleSlugs";
import { DARK_MODAL_CLASSES } from "../primitives/TelemetryPrimitives";
import { TowIcon } from "../primitives/TowIcons";
import { useLocale, type MessageKey } from "@/app/lib/i18n";

const HITCH_CODE = { "Class I": "c1", "Class II": "c2", "Class III": "c3", "Class IV": "c4", "Class V": "c5" } as const;

interface VehicleCompareProps {
  isOpen: boolean;
  onClose: () => void;
  vehicles: Vehicles[];
  onRemoveVehicle: (index: number) => void;
  onClearAll: () => void;
}

export default function VehicleCompare({ isOpen, onClose, vehicles, onRemoveVehicle, onClearAll }: VehicleCompareProps) {
  const { t } = useLocale();
  if (!vehicles.length) return null;
  const maxTow = Math.max(0, ...vehicles.map((v) => v.Trim?.[0]?.["Max Towing Capacity"] || 0));

  const rows: { id: string; label: string; render: (v: Vehicles, cap: number) => React.ReactNode }[] = [
    {
      id: "maxTow",
      label: t("cmp.row.maxTow"),
      render: (_v, cap) => {
        const winner = vehicles.length > 1 && cap === maxTow && cap > 0;
        return (
          <div className="flex items-center gap-2">
            <span className={`text-lg font-black ${winner ? "text-emerald-700 dark:text-emerald-400" : "text-ink"}`}>{cap.toLocaleString()} lbs</span>
            {winner && <Chip size="sm" color="success" variant="flat" className="h-5 text-[10px]">{t("cmp.highest")}</Chip>}
          </div>
        );
      },
    },
    { id: "safe80", label: t("cmp.row.safe80"), render: (_v, cap) => <span className="font-semibold text-emerald-700 dark:text-emerald-400">{Math.round(cap * 0.8).toLocaleString()} lbs</span> },
    { id: "estPayload", label: t("cmp.row.estPayload"), render: (v, cap) => <span className="font-medium text-ink-muted">~{estimateVehiclePayload(`${v.Make} ${v.Model}`, cap).toLocaleString()} lbs</span> },
    {
      id: "hitch",
      label: t("cmp.row.hitch"),
      render: (_v, cap) => {
        const h = getHitchClass(cap);
        const code = HITCH_CODE[h.hitchClass];
        return <Chip size="sm" color="primary" variant="flat">{t(`advisor.hitch.${code}.label` as MessageKey)} ({t(`advisor.hitch.${code}.recv` as MessageKey)})</Chip>;
      },
    },
    { id: "engine", label: t("cmp.row.engine"), render: (v) => <span className="text-ink-muted">{v.Trim?.[0]?.Engine || t("cmp.stdSpec")}</span> },
    { id: "drivetrain", label: t("cmp.row.drivetrain"), render: (v) => <span className="text-ink-muted">{v.Trim?.[0]?.Drivetrain || t("cmp.std")}</span> },
    { id: "notes", label: t("cmp.row.notes"), render: (v) => <span className="text-xs text-ink-subtle leading-relaxed">{v.Trim?.[0]?.Notes || t("cmp.stdNotes")}</span> },
  ];

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="4xl" scrollBehavior="inside" classNames={DARK_MODAL_CLASSES}>
      <ModalContent>
        <ModalHeader className="flex justify-between items-center pr-8">
          <div>
            <h3 className="text-xl font-bold flex items-center gap-2.5">
              <TowIcon name="scale" size={20} className="text-accent" />
              <span>{t("cmp.title")}</span>
            </h3>
            <p className="text-xs text-ink-subtle font-normal mt-0.5">{vehicles.length === 1 ? t("cmp.countOne") : t("cmp.countMany", { n: vehicles.length })}</p>
          </div>
          <Button size="sm" color="danger" variant="light" onPress={onClearAll}>{t("cmp.clearAll")}</Button>
        </ModalHeader>

        <ModalBody className="py-4">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-edge">
                  <th className="p-3 text-xs uppercase tracking-wider text-ink-subtle font-bold w-40">{t("cmp.specCol")}</th>
                  {vehicles.map((v, idx) => (
                    <th key={idx} className="p-3 text-left">
                      <div className="flex justify-between items-start gap-2">
                        <div>
                          <p className="font-bold text-ink text-base">{v.Year} {v.Make} {v.Model}</p>
                          <p className="text-xs text-teal-700 dark:text-teal-400 font-medium">{v.Trim?.[0]?.TrimName || t("cmp.std")}</p>
                        </div>
                        <Button isIconOnly size="sm" variant="light" color="danger" onPress={() => onRemoveVehicle(idx)} className="h-6 w-6 min-w-6 text-ink-subtle hover:text-rose-700 dark:text-rose-400">
                          ✕
                        </Button>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-edge/80">
                {rows.map((row) => (
                  <tr key={row.id}>
                    <td className="p-3 text-xs font-semibold text-ink-subtle">{row.label}</td>
                    {vehicles.map((v, idx) => (
                      <td key={idx} className="p-3">{row.render(v, v.Trim?.[0]?.["Max Towing Capacity"] || 0)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </ModalBody>

        <ModalFooter className="flex flex-wrap items-center justify-between gap-2">
          <Link
            href={comparePagePath(
              vehicles.map((v) => ({ make: v.Make, model: v.Model, year: v.Year }))
            )}
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold bg-teal-700 hover:bg-teal-800 text-white dark:bg-teal-500 dark:hover:bg-teal-400 dark:text-slate-950 transition-colors"
          >
            <span>{t("cmpPage.openFullPage")}</span>
            <span aria-hidden="true">→</span>
          </Link>
          <Button color="primary" variant="flat" onPress={onClose} size="sm">{t("cmp.close")}</Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
