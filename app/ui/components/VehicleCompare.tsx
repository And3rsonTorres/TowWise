"use client";
import React from "react";
import { Modal, ModalContent, ModalHeader, ModalBody, ModalFooter, Button, Chip } from "@heroui/react";
import { Vehicles } from "@/app/lib/Types";
import { getHitchClass, estimateVehiclePayload } from "@/app/lib/utils/TowCalculations";
import { DARK_MODAL_CLASSES } from "../primitives/TelemetryPrimitives";

interface VehicleCompareProps {
  isOpen: boolean;
  onClose: () => void;
  vehicles: Vehicles[];
  onRemoveVehicle: (index: number) => void;
  onClearAll: () => void;
}

export default function VehicleCompare({ isOpen, onClose, vehicles, onRemoveVehicle, onClearAll }: VehicleCompareProps) {
  if (!vehicles.length) return null;
  const maxTow = Math.max(0, ...vehicles.map((v) => v.Trim?.[0]?.["Max Towing Capacity"] || 0));

  const rows: { label: string; render: (v: Vehicles, cap: number) => React.ReactNode }[] = [
    {
      label: "Max Tow Capacity",
      render: (_v, cap) => {
        const winner = cap === maxTow && cap > 0;
        return (
          <div className="flex items-center gap-2">
            <span className={`text-lg font-black ${winner ? "text-emerald-400" : "text-white"}`}>{cap.toLocaleString()} lbs</span>
            {winner && <Chip size="sm" color="success" variant="flat" className="h-5 text-[10px]">Highest</Chip>}
          </div>
        );
      },
    },
    { label: "80% Safe Tow Limit", render: (_v, cap) => <span className="font-semibold text-emerald-400">{Math.round(cap * 0.8).toLocaleString()} lbs</span> },
    { label: "Est. Payload Rating", render: (v, cap) => <span className="font-medium text-slate-200">~{estimateVehiclePayload(`${v.Make} ${v.Model}`, cap).toLocaleString()} lbs</span> },
    {
      label: "Hitch Receiver",
      render: (_v, cap) => {
        const h = getHitchClass(cap);
        return <Chip size="sm" color="primary" variant="flat">{h.hitchClass} ({h.receiverSize})</Chip>;
      },
    },
    { label: "Powertrain / Engine", render: (v) => <span className="text-slate-300">{v.Trim?.[0]?.Engine || "Standard Spec"}</span> },
    { label: "Drivetrain", render: (v) => <span className="text-slate-300">{v.Trim?.[0]?.Drivetrain || "Standard"}</span> },
    { label: "Manufacturer Notes", render: (v) => <span className="text-xs text-slate-400 leading-relaxed">{v.Trim?.[0]?.Notes || "Standard factory equipment."}</span> },
  ];

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="4xl" scrollBehavior="inside" classNames={DARK_MODAL_CLASSES}>
      <ModalContent>
        <ModalHeader className="flex justify-between items-center pr-8">
          <div>
            <h3 className="text-xl font-bold">⚖️ Side-by-Side Vehicle Comparison</h3>
            <p className="text-xs text-slate-400 font-normal mt-0.5">Comparing {vehicles.length} vehicle{vehicles.length > 1 ? "s" : ""}</p>
          </div>
          <Button size="sm" color="danger" variant="light" onPress={onClearAll}>Clear All</Button>
        </ModalHeader>

        <ModalBody className="py-4">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-slate-800">
                  <th className="p-3 text-xs uppercase tracking-wider text-slate-400 font-bold w-40">Specification</th>
                  {vehicles.map((v, idx) => (
                    <th key={idx} className="p-3 text-left">
                      <div className="flex justify-between items-start gap-2">
                        <div>
                          <p className="font-bold text-white text-base">{v.Year} {v.Make} {v.Model}</p>
                          <p className="text-xs text-teal-400 font-medium">{v.Trim?.[0]?.TrimName || "Standard"}</p>
                        </div>
                        <Button isIconOnly size="sm" variant="light" color="danger" onPress={() => onRemoveVehicle(idx)} className="h-6 w-6 min-w-6 text-slate-400 hover:text-rose-400">
                          ✕
                        </Button>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {rows.map((row) => (
                  <tr key={row.label}>
                    <td className="p-3 text-xs font-semibold text-slate-400">{row.label}</td>
                    {vehicles.map((v, idx) => (
                      <td key={idx} className="p-3">{row.render(v, v.Trim?.[0]?.["Max Towing Capacity"] || 0)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </ModalBody>

        <ModalFooter>
          <Button color="primary" onPress={onClose} size="sm">Close Comparison</Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
