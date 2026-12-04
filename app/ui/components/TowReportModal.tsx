"use client";
import React from "react";
import { Modal, ModalContent, ModalHeader, ModalBody, ModalFooter, Button, Chip, Divider } from "@heroui/react";
import { Vehicles } from "@/app/lib/Types";
import { DARK_MODAL_CLASSES, MetricTile } from "../primitives/TelemetryPrimitives";

const CHECKLIST = [
  "Hitch coupler locked onto ball with safety pin in place.",
  'Dual safety chains crossed in an "X" under the tongue to cradle coupler if unhooked.',
  "Breakaway switch cable secured to vehicle frame (not hitch ball).",
  "7-pin electrical plug connected and tested (Brake lights, Turn signals, Running lights).",
  "Trailer brake controller tested with manual lever at low speed (5–10 MPH).",
  "Trailer and vehicle tires inflated to cold PSI stated on door jamb & trailer placards.",
  "Wheel lug nuts torqued to manufacturer specifications.",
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
  const trim = vehicle.Trim?.[0];
  const maxTow = trim?.["Max Towing Capacity"] || 0;
  const safety80 = Math.round(maxTow * 0.8);
  const tongue12 = Math.round(trailerWeight * 0.12);
  const utilization = maxTow > 0 ? Math.round((trailerWeight / maxTow) * 100) : 0;
  const isSafe = trailerWeight <= safety80;
  const isCaution = trailerWeight > safety80 && trailerWeight <= maxTow;

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="3xl" scrollBehavior="inside" classNames={DARK_MODAL_CLASSES}>
      <ModalContent>
        <ModalHeader className="flex justify-between items-center pr-8">
          <div>
            <h3 className="text-xl font-bold">📄 Official Tow Safety Clearance Certificate</h3>
            <p className="text-xs text-ink-subtle font-normal mt-0.5">TowWise Compliance &amp; Roadside Safety Sheet</p>
          </div>
          <Chip color={isSafe ? "success" : isCaution ? "warning" : "danger"} variant="flat">
            {isSafe ? "VERIFIED SAFE" : isCaution ? "CAUTION" : "OVERLOADED"}
          </Chip>
        </ModalHeader>

        <ModalBody className="py-4 space-y-4" id="tow-certificate">
          <div className="hidden print:block text-center border-b pb-4 mb-4">
            <h1 className="text-2xl font-black text-black">TOWWISE SAFETY CLEARANCE CERTIFICATE</h1>
            <p className="text-sm text-gray-600">Generated on {new Date().toLocaleDateString()}</p>
          </div>

          <div className="p-4 bg-surface-raised/60 rounded-xl border border-edge-strong/60">
            <h4 className="text-xs uppercase tracking-wider text-ink-subtle font-bold mb-2">Vehicle Specification</h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
              {[
                ["Vehicle:", `${vehicle.Year} ${vehicle.Make} ${vehicle.Model}`, true],
                ["Trim / Edition:", trim?.TrimName || "Standard", true],
                ["Engine:", trim?.Engine || "Standard Spec", false],
                ["Drivetrain:", trim?.Drivetrain || "Standard", false],
              ].map(([lbl, val, bold]) => (
                <div key={String(lbl)}>
                  <span className="text-xs text-ink-subtle block">{lbl}</span>
                  {bold ? <strong className="text-ink">{val}</strong> : <span className="text-ink-muted">{val}</span>}
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <MetricTile align="center" tone="dark" label="Max Rated Capacity" value={`${maxTow.toLocaleString()} lbs`} valueClass="text-teal-700 dark:text-teal-400" />
            <MetricTile align="center" tone="dark" label="80% Safety Ceiling" value={`${safety80.toLocaleString()} lbs`} valueClass="text-emerald-700 dark:text-emerald-400" />
            <MetricTile align="center" tone="dark" label="Loaded Trailer Weight" value={`${trailerWeight.toLocaleString()} lbs`} valueClass="text-sky-700 dark:text-sky-400" />
            <MetricTile align="center" tone="dark" label="Target Tongue Weight" value={`~${tongue12.toLocaleString()} lbs`} valueClass="text-teal-700 dark:text-teal-300" />
          </div>

          <div className={`p-4 rounded-xl border ${isSafe ? "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800" : isCaution ? "bg-orange-50 dark:bg-orange-950/30 border-orange-300 dark:border-orange-700/70" : "bg-rose-50 dark:bg-rose-950/30 border-rose-300 dark:border-rose-800"}`}>
            <h4 className="text-sm font-bold mb-1">
              {isSafe ? "✅ Safe Towing Clearance Verified" : isCaution ? "⚠️ Caution: Operating Near Tow Limit" : "❌ Dangerous Configuration: Overloaded"}
            </h4>
            <p className="text-xs text-ink-muted leading-relaxed">
              Trailer utilization is currently at <strong>{utilization}%</strong> of the manufacturer maximum rating.{" "}
              {isSafe ? "This configuration maintains an optimal safety buffer for mountainous terrain, passenger comfort, and sudden braking." : "Ensure your trailer has functional electric brakes and inspect tire pressures before departure."}
            </p>
          </div>

          <Divider className="my-2 bg-surface-raised" />

          <div>
            <h4 className="text-xs uppercase font-bold tracking-wider text-ink-subtle mb-2">Pre-Departure Safety Checklist</h4>
            <ul className="text-xs space-y-1.5 text-ink-muted list-disc list-inside">
              {CHECKLIST.map((item) => <li key={item}>{item}</li>)}
            </ul>
          </div>

          <p className="text-[11px] text-slate-500 italic pt-2">
            Disclaimer: TowWise is an independent informational resource. Always verify all ratings against your vehicle owner&apos;s manual and driver door jamb tire certification sticker.
          </p>
        </ModalBody>

        <ModalFooter className="flex justify-between items-center">
          <Button variant="light" color="default" onPress={onClose} size="sm">Close</Button>
          <Button color="primary" onPress={() => window.print()} size="sm" startContent={<span>🖨️</span>}>Print / Save as PDF</Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
