"use client";
import React, { useState } from "react";
import { Card, CardHeader, CardBody, Chip, Slider } from "@heroui/react";
import { calculateEvTowingRange, isElectricVehicle } from "@/app/lib/utils/EvRangeCalculator";
import { MetricTile } from "../primitives/TelemetryPrimitives";

export default function EvRangeAdvisor({
  vehicleModel,
  engineDesc,
  notes,
  trailerWeight,
}: {
  vehicleModel: string;
  engineDesc?: string;
  notes?: string;
  trailerWeight: number;
}) {
  const [cruisingSpeed, setCruisingSpeed] = useState(65);
  if (!isElectricVehicle(vehicleModel, engineDesc, notes)) return null;
  const ev = calculateEvTowingRange(vehicleModel, trailerWeight, cruisingSpeed, engineDesc);

  return (
    <div className="w-full max-w-4xl mx-auto my-6 px-4">
      <Card className="bg-gradient-to-r from-blue-950/70 via-slate-900/90 to-teal-950/70 border border-teal-300 dark:border-teal-800/60 shadow-2xl backdrop-blur-md">
        <CardHeader className="flex flex-col items-start gap-1 pb-1">
          <div className="flex items-center justify-between w-full">
            <h3 className="text-lg md:text-xl font-bold text-ink flex items-center gap-2">
              <span className="text-2xl">⚡</span> Electric Vehicle (EV) Towing Range Estimator
            </h3>
            <Chip color="secondary" variant="flat" size="sm" className="font-semibold">Aerodynamic Drag Model</Chip>
          </div>
          <p className="text-xs text-ink-muted">
            Real-world battery range degradation analysis for <span className="text-teal-700 dark:text-teal-300 font-semibold">{vehicleModel}</span> while towing.
          </p>
        </CardHeader>

        <CardBody className="gap-5 pt-2">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <MetricTile tone="dark" label="EPA Unloaded Range" value={ev.baseRangeMiles} unit="miles" valueClass="text-ink-muted" sub="Solo vehicle highway" />
            <MetricTile tone="teal" label="Estimated Towing Range" labelClass="text-teal-700 dark:text-teal-300" value={ev.towingRangeMiles} unit="miles" valueClass="text-teal-700 dark:text-teal-300" badge={{ text: `-${ev.rangeDropPercent}% Drop`, color: "danger" }} />
            <MetricTile tone="dark" label="Energy Consumption" value={`~${ev.consumptionWhPerMile}`} unit="Wh/mi" valueClass="text-sky-700 dark:text-sky-400" sub="~1.2–1.5 mi/kWh" />
            <MetricTile tone="dark" label="Recommended Staging" value={<span className="text-xs font-semibold leading-snug block mt-0.5">{ev.chargingStopsRecommended}</span>} valueClass="text-teal-700 dark:text-teal-300" />
          </div>

          <div className="bg-surface/60 p-4 rounded-xl border border-edge">
            <div className="flex justify-between items-center mb-2">
              <label className="text-xs font-bold text-ink-muted">
                Highway Cruising Speed: <span className="text-teal-700 dark:text-teal-400 font-extrabold">{cruisingSpeed} MPH</span>
              </label>
              <span className="text-xs text-ink-subtle">Speed drastically affects aero drag</span>
            </div>
            <Slider size="sm" step={1} minValue={50} maxValue={80} value={cruisingSpeed} onChange={(v) => setCruisingSpeed(typeof v === "number" ? v : v[0])} color="primary" className="max-w-full" />
            <div className="grid grid-cols-3 gap-2 mt-3 text-center text-xs">
              {[
                ["At 55 MPH", ev.speedImpact.at55mph, "text-emerald-700 dark:text-emerald-400"],
                ["At 65 MPH", ev.speedImpact.at65mph, "text-teal-700 dark:text-teal-300"],
                ["At 75 MPH", ev.speedImpact.at75mph, "text-rose-700 dark:text-rose-400"],
              ].map(([lbl, mi, cls]) => (
                <div key={String(lbl)} className="p-2 bg-surface-deep/60 rounded border border-edge">
                  <span className="text-ink-subtle block">{lbl}</span>
                  <strong className={`${cls} font-bold`}>{mi} mi</strong>
                </div>
              ))}
            </div>
            <p className="text-xs text-ink-muted mt-3 italic">
              💡 {ev.advice} Look for pull-through DC fast chargers to avoid unhitching your trailer at charge stops.
            </p>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
