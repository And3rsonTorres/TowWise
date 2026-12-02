"use client";
import React, { useState, useMemo, useEffect } from "react";
import { Card, CardHeader, CardBody, Chip, Button, Tabs, Tab } from "@heroui/react";
import {
  calculate80PercentRule,
  calculateTongueWeight,
  getHitchClass,
  calculatePayloadAllowance,
  estimateVehiclePayload,
} from "@/app/lib/utils/TowCalculations";
import {
  calculateHitchDrop,
  getVehicleDefaultHitchHeight,
  detectVehicleBodyType,
  HITCH_BALL_SIZE_OPTIONS,
  BallDiameterSize,
} from "@/app/lib/utils/HitchDropCalculator";
import { HitchLevelingDiagram } from "./HitchLevelingDiagram";
import QuickGuideButton from "./guides/QuickGuideModal";
import {
  GaugeProgressCard,
  HeightSliderTile,
  MetricTile,
  NumberFieldCard,
  SurfacePanel,
  statusToChipColor,
} from "../primitives/TelemetryPrimitives";

interface TrailerAdvisorProps {
  maxTowingCapacity: number;
  vehicleName: string;
  scannedPayloadLbs?: number;
}

const TRAILER_CATEGORIES = [
  { title: "Class I: Light Utility & Watercraft", weightRange: "Up to 2,000 lbs", minWeight: 500, maxWeight: 2000, icon: "🚤", examples: "Jet skis, canoe/kayak trailer, motorcycle trailer, teardrop micro-camper" },
  { title: "Class II: Small Campers & Fishing Boats", weightRange: "2,001 – 3,500 lbs", minWeight: 2001, maxWeight: 3500, icon: "🏕️", examples: "Pop-up tent campers, 16–20 ft aluminum fishing boats, small enclosed cargo trailers" },
  { title: "Class III: Mid-Size Travel Trailers", weightRange: "3,501 – 5,000 lbs", minWeight: 3501, maxWeight: 5000, icon: "🚙", examples: "20–24 ft travel trailers, fiberglass bowriders/ski boats, single-horse trailers" },
  { title: "Class IV: Heavy Travel Trailers & Toy Haulers", weightRange: "5,001 – 10,000 lbs", minWeight: 5001, maxWeight: 10000, icon: "🚐", examples: "25–34 ft travel trailers, dual-horse trailers, multi-ATV toy haulers, heavy dump trailers" },
  { title: "Class V: 5th Wheels & Commercial Hauling", weightRange: "10,001+ lbs", minWeight: 10001, maxWeight: 30000, icon: "🚛", examples: "Fifth-wheel RVs, multi-car haulers, industrial machinery, gooseneck trailers" },
] as const;

export default function TrailerAdvisor({ maxTowingCapacity, vehicleName, scannedPayloadLbs }: TrailerAdvisorProps) {
  const [activeTab, setActiveTab] = useState("compatibility");
  const [trailerWeight, setTrailerWeight] = useState(Math.round(maxTowingCapacity * 0.7));
  const estimatedPayload = useMemo(() => estimateVehiclePayload(vehicleName, maxTowingCapacity), [vehicleName, maxTowingCapacity]);
  const [maxPayload, setMaxPayload] = useState(scannedPayloadLbs || estimatedPayload);

  useEffect(() => setTrailerWeight(Math.round(maxTowingCapacity * 0.7)), [maxTowingCapacity]);
  useEffect(() => setMaxPayload(scannedPayloadLbs && scannedPayloadLbs > 0 ? scannedPayloadLbs : estimatedPayload), [scannedPayloadLbs, estimatedPayload]);

  const [adultCount, setAdultCount] = useState(2);
  const [childCount, setChildCount] = useState(0);
  const [cargoWeight, setCargoWeight] = useState(150);
  const [hitchEquipmentWeight, setHitchEquipmentWeight] = useState(75);

  const defaultHitchHeight = useMemo(() => getVehicleDefaultHitchHeight(vehicleName), [vehicleName]);
  const vehicleBodyType = useMemo(() => detectVehicleBodyType(vehicleName), [vehicleName]);
  const [hitchHeight, setHitchHeight] = useState(defaultHitchHeight);
  const [couplerHeight, setCouplerHeight] = useState(17);
  const [accountForSquat, setAccountForSquat] = useState(true);
  const [selectedBallSize, setSelectedBallSize] = useState<BallDiameterSize | null>(null);

  const hitchDrop = useMemo(
    () => calculateHitchDrop({ hitchReceiverHeight: hitchHeight, trailerCouplerHeight: couplerHeight, accountForSquat, grossTrailerWeight: trailerWeight }),
    [hitchHeight, couplerHeight, accountForSquat, trailerWeight]
  );
  const activeBallSize = selectedBallSize || hitchDrop.ballDiameterRecommendation;
  const eighty = useMemo(() => calculate80PercentRule(maxTowingCapacity, trailerWeight), [maxTowingCapacity, trailerWeight]);
  const tongue = useMemo(() => calculateTongueWeight(trailerWeight), [trailerWeight]);
  const hitchClass = useMemo(() => getHitchClass(trailerWeight, tongue.recommendedTongueWeight), [trailerWeight, tongue.recommendedTongueWeight]);
  const payload = useMemo(
    () => calculatePayloadAllowance({ maxPayload, adultCount, childCount, cargoWeight, tongueWeight: tongue.recommendedTongueWeight, hitchEquipmentWeight }),
    [maxPayload, adultCount, childCount, cargoWeight, tongue.recommendedTongueWeight, hitchEquipmentWeight]
  );

  const payloadFields = [
    { label: "Adults (175 lbs)", value: adultCount, min: 1, max: 8, onChange: setAdultCount, helper: `= ${adultCount * 175} lbs` },
    { label: "Children (80 lbs)", value: childCount, min: 0, max: 6, onChange: setChildCount, helper: `= ${childCount * 80} lbs` },
    { label: "Cargo / Luggage (lbs)", value: cargoWeight, min: 0, onChange: setCargoWeight, helper: "Trunk & bed gear" },
    { label: "Hitch Gear / WDH", value: hitchEquipmentWeight, min: 0, onChange: setHitchEquipmentWeight, helper: "Hitch ball & bars" },
  ];

  return (
    <div className="w-full max-w-4xl mx-auto my-8 px-4">
      <Card className="bg-slate-900/85 border border-slate-800 shadow-2xl backdrop-blur-md">
        <CardHeader className="flex flex-col items-start gap-1 pb-2">
          <div className="flex items-center justify-between w-full">
            <div className="flex items-center gap-2">
              <span className="text-2xl">⚖️</span>
              <h3 className="text-xl md:text-2xl font-bold text-white">Towing Safety &amp; Weight Calculator Studio</h3>
            </div>
            <Chip color="primary" variant="flat" size="sm" className="hidden sm:flex font-semibold">
              v3 Telemetry Suite
            </Chip>
          </div>
          <p className="text-sm text-slate-300">
            Real-time multi-metric calculations for <span className="text-teal-400 font-semibold">{vehicleName}</span> ({maxTowingCapacity.toLocaleString()} lbs rated).
          </p>
        </CardHeader>

        <CardBody className="gap-6 pt-2">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <MetricTile
              label="80% Safe Tow Limit"
              value={eighty.safetyCeiling.toLocaleString()}
              unit="lbs"
              valueClass="text-emerald-400"
              badge={{ text: `${eighty.utilizationPercent}% Used`, color: statusToChipColor(eighty.status) }}
            />
            <MetricTile
              label="Tongue Weight (12%)"
              value={tongue.recommendedTongueWeight.toLocaleString()}
              unit="lbs"
              valueClass="text-sky-400"
              sub={`Safe: ${tongue.minTongueWeight}–${tongue.maxTongueWeight} lbs`}
            />
            <MetricTile label="Hitch Class Required" value={hitchClass.hitchClass} valueClass="text-teal-400" sub={hitchClass.receiverSize} />
            <MetricTile
              label="Remaining Payload"
              value={payload.remainingPayload.toLocaleString()}
              unit="lbs"
              valueClass={payload.remainingPayload >= 0 ? "text-teal-400" : "text-rose-400"}
              badge={{ text: payload.status === "overloaded" ? "Overloaded" : `${payload.utilizationPercent}% Used`, color: statusToChipColor(payload.status) }}
            />
          </div>

          <Tabs
            selectedKey={activeTab}
            onSelectionChange={(key) => setActiveTab(String(key))}
            variant="solid"
            color="primary"
            className="w-full"
            classNames={{
              tabList: "bg-slate-950/70 border border-slate-800 p-1 rounded-xl w-full flex",
              cursor: "bg-primary shadow-lg",
              tab: "text-slate-300 data-[selected=true]:text-white font-semibold text-xs sm:text-sm py-2",
            }}
          >
            <Tab key="compatibility" title="1. 80% Safety & Categories">
              <div className="space-y-5 pt-3">
                <GaugeProgressCard
                  title="Loaded Trailer Weight Simulation"
                  statusText={eighty.badgeText}
                  statusColor={statusToChipColor(eighty.status)}
                  advice={eighty.advice}
                  inputLabel="Trailer Weight (lbs)"
                  inputValue={trailerWeight}
                  onInputChange={setTrailerWeight}
                  progressPercent={eighty.utilizationPercent}
                  barLabels={[
                    <span key="l">0 lbs</span>,
                    <span key="m" className="text-emerald-400 font-semibold">80% Margin ({eighty.safetyCeiling.toLocaleString()} lbs)</span>,
                    <span key="r" className="text-orange-400 font-semibold">100% Rating ({maxTowingCapacity.toLocaleString()} lbs)</span>,
                  ]}
                  footerLeft={<>Simulating: <strong className="text-white">{trailerWeight.toLocaleString()} lbs</strong></>}
                  footerRight={<>Current Load: <strong className="text-white">{eighty.utilizationPercent}%</strong> of vehicle capacity</>}
                />

                <div>
                  <h4 className="text-sm font-bold text-slate-200 uppercase tracking-wider mb-3">
                    Compatible Trailer Classes for {maxTowingCapacity.toLocaleString()} lbs
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {TRAILER_CATEGORIES.map((cat) => {
                      const full = maxTowingCapacity >= cat.maxWeight;
                      const partial = !full && maxTowingCapacity >= cat.minWeight;
                      return (
                        <div
                          key={cat.title}
                          className={`p-3 rounded-lg border flex flex-col justify-between ${
                            full ? "bg-slate-800/40 border-slate-700" : partial ? "bg-orange-950/20 border-orange-700/50" : "bg-slate-900/30 border-slate-800/40 opacity-60"
                          }`}
                        >
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-semibold text-white flex items-center gap-2 text-sm">
                              <span>{cat.icon}</span>
                              <span>{cat.title}</span>
                            </span>
                            <Chip size="sm" color={full ? "success" : partial ? "warning" : "danger"} variant="flat">
                              {full ? "Fully Compatible" : partial ? "Light Models Only" : "Exceeds Capacity"}
                            </Chip>
                          </div>
                          <p className="text-xs text-teal-400 font-medium">{cat.weightRange}</p>
                          <p className="text-xs text-slate-300 mt-1 leading-relaxed">{cat.examples}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </Tab>

            <Tab key="tongue_hitch" title="2. Tongue Weight & Hitch">
              <div className="space-y-5 pt-3">
                <SurfacePanel>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <h4 className="text-base font-bold text-white">🎯 10%–15% Tongue Weight Target Range</h4>
                    <div className="flex items-center gap-2">
                      <QuickGuideButton guideId="tongue-sway" label="Sway Physics Guide" compact />
                      <Chip color={statusToChipColor(tongue.status)} variant="flat" size="sm" className="font-semibold">
                        {tongue.statusText}
                      </Chip>
                    </div>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed mb-4">{tongue.advice}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <MetricTile align="center" tone="dark" label="Minimum 10% (Floor)" value={`${tongue.minTongueWeight.toLocaleString()} lbs`} valueClass="text-orange-400" sub="Below this = Sway Risk" />
                    <MetricTile align="center" tone="emerald" label="Recommended (12% Target)" labelClass="text-emerald-300" value={`${tongue.recommendedTongueWeight.toLocaleString()} lbs`} valueClass="text-emerald-400" sub="Optimal Stability" />
                    <MetricTile align="center" tone="dark" label="Maximum 15% (Ceiling)" value={`${tongue.maxTongueWeight.toLocaleString()} lbs`} valueClass="text-sky-400" sub="Above this = Rear Squat" />
                  </div>
                </SurfacePanel>

                <SurfacePanel>
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="text-base font-bold text-white">🔩 Required Hitch Receiver Class: {hitchClass.hitchClass}</h4>
                    <Chip color="primary" variant="flat" size="sm" className="font-semibold">{hitchClass.receiverSize}</Chip>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed mb-4">{hitchClass.description}</p>
                  <div className="grid grid-cols-2 gap-3">
                    <MetricTile tone="dark" size="sm" label="Hitch Max GTW" value={`${hitchClass.maxGrossTrailerWeight.toLocaleString()} lbs`} />
                    <MetricTile tone="dark" size="sm" label="Hitch Max Tongue Weight" value={`${hitchClass.maxTongueWeight.toLocaleString()} lbs`} />
                  </div>
                </SurfacePanel>
              </div>
            </Tab>

            <Tab key="payload" title="3. Payload & Passenger Calc">
              <div className="space-y-5 pt-3">
                <GaugeProgressCard
                  title="📦 Total Vehicle Payload Utilization"
                  statusText={payload.statusText}
                  statusColor={statusToChipColor(payload.status)}
                  advice={payload.advice}
                  extraAction={<QuickGuideButton guideId="payload-trap" label="Why Payload Runs Out First" compact />}
                  inputLabel="Door Sticker Payload (lbs)"
                  inputDescription="Check driver door tire placard"
                  inputValue={maxPayload}
                  inputMin={1}
                  onInputChange={setMaxPayload}
                  progressPercent={payload.utilizationPercent}
                  barLabels={[
                    <span key="l">0 lbs</span>,
                    <span key="m">Total Load: <strong className="text-white">{payload.totalLoad.toLocaleString()} lbs</strong></span>,
                    <span key="r" className="text-orange-400 font-semibold">GVWR Payload Limit: {maxPayload.toLocaleString()} lbs</span>,
                  ]}
                  footerLeft={
                    <>
                      Remaining Headroom:{" "}
                      <strong className={payload.remainingPayload >= 0 ? "text-emerald-400" : "text-rose-400"}>
                        {payload.remainingPayload.toLocaleString()} lbs
                      </strong>
                    </>
                  }
                  footerRight={<>Utilization: <strong className="text-white">{payload.utilizationPercent}%</strong></>}
                />

                <div className="bg-slate-800/40 p-4 rounded-xl border border-slate-700/80">
                  <h4 className="text-xs uppercase font-bold tracking-wider text-slate-300 mb-3">
                    What&apos;s Inside Your Vehicle (Payload Breakdown)
                  </h4>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {payloadFields.map((f) => (
                      <NumberFieldCard key={f.label} {...f} />
                    ))}
                  </div>
                  <div className="mt-3 p-2.5 bg-blue-950/30 border border-blue-800/40 rounded-lg text-xs text-blue-200 flex items-center justify-between">
                    <span>
                      🔗 Trailer Tongue Weight automatically included: <strong className="text-white">{tongue.recommendedTongueWeight.toLocaleString()} lbs</strong>
                    </span>
                    <span className="text-[10px] text-blue-300">Synced from Tab 1 &amp; 2</span>
                  </div>
                </div>
              </div>
            </Tab>

            <Tab key="hitch_drop" title="4. Hitch Drop & Leveling">
              <div className="space-y-5 pt-3">
                <SurfacePanel>
                  <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3 mb-4">
                    <div>
                      <h4 className="text-base font-bold text-white flex flex-wrap items-center gap-2">
                        <span>📐 Ball Mount Requirement:</span>
                        <Chip color={statusToChipColor(hitchDrop.mountType)} variant="flat" size="sm" className="font-bold text-sm">
                          {hitchDrop.recommendedMountSize}
                        </Chip>
                      </h4>
                      <p className="text-xs text-slate-300 mt-1 leading-relaxed">{hitchDrop.stanceAdvice}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 bg-slate-900/80 px-3 py-2 rounded-xl border border-slate-700">
                      <span className="text-xs text-slate-400 font-semibold">Hitch Ball Size:</span>
                      <Chip color="primary" variant="solid" size="sm" className="font-extrabold text-sm">{activeBallSize} Ball</Chip>
                    </div>
                  </div>

                  <HitchLevelingDiagram
                    vehicleName={vehicleName}
                    vehicleBodyType={vehicleBodyType}
                    hitchDropResult={hitchDrop}
                    ballSize={activeBallSize}
                    grossTrailerWeight={trailerWeight}
                    tongueWeight={tongue.recommendedTongueWeight}
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <HeightSliderTile
                      label="1. Hitch Receiver Height (H)"
                      value={hitchHeight}
                      defaultValue={defaultHitchHeight}
                      defaultTag={`Default (${defaultHitchHeight}")`}
                      min={10}
                      max={32}
                      color="primary"
                      badgeClass="text-sky-400 bg-sky-950/60 border-sky-800/60"
                      resetClass="text-sky-400 hover:text-sky-300"
                      helper="Ground to inside receiver tube"
                      onChange={setHitchHeight}
                    />
                    <HeightSliderTile
                      label="2. Level Trailer Coupler (C)"
                      value={couplerHeight}
                      defaultValue={17}
                      defaultTag='Std (17")'
                      min={10}
                      max={30}
                      color="success"
                      badgeClass="text-emerald-400 bg-emerald-950/60 border-emerald-800/60"
                      resetClass="text-emerald-400 hover:text-emerald-300"
                      helper="Ground to level coupler base"
                      onChange={setCouplerHeight}
                    />
                    <SurfacePanel variant="subtle" className="flex flex-col justify-between">
                      <div>
                        <div className="flex justify-between items-center mb-1">
                          <label className="text-xs font-semibold text-slate-200">3. Suspension Squat</label>
                          <span className="text-[10px] text-slate-400">Under Load</span>
                        </div>
                        <span className="text-[10px] text-slate-400 block mb-2">Pickups &amp; SUVs squat ~1.25&quot; under tongue weight</span>
                      </div>
                      <Button
                        size="sm"
                        variant={accountForSquat ? "solid" : "bordered"}
                        color={accountForSquat ? "primary" : "default"}
                        onPress={() => setAccountForSquat(!accountForSquat)}
                        className="w-full text-xs font-semibold"
                      >
                        {accountForSquat ? '✓ Squat Compensated (-1.25")' : "Off (Unladen Height Only)"}
                      </Button>
                    </SurfacePanel>
                  </div>

                  <div className="mt-4 pt-4 border-t border-slate-700/80">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 mb-3">
                      <div>
                        <h5 className="text-sm font-bold text-white flex items-center gap-2">
                          <span>⚪ Hitch Ball Size:</span>
                          <Chip size="sm" variant="flat" color="primary" className="font-bold text-xs">Active: {activeBallSize}</Chip>
                        </h5>
                        <p className="text-xs text-slate-300 mt-0.5">
                          Select a commercial hitch ball diameter to verify capacity and preview its physical scale in the diagram.
                        </p>
                      </div>
                      {selectedBallSize && selectedBallSize !== hitchDrop.ballDiameterRecommendation && (
                        <Button size="sm" variant="light" color="primary" className="text-xs h-7 font-semibold" onPress={() => setSelectedBallSize(null)}>
                          ↺ Auto-Match ({hitchDrop.ballDiameterRecommendation})
                        </Button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {HITCH_BALL_SIZE_OPTIONS.map((opt) => {
                        const isSelected = opt.size === activeBallSize;
                        const isRec = opt.size === hitchDrop.ballDiameterRecommendation;
                        const underrated = trailerWeight > opt.maxGrossWeightLbs;
                        return (
                          <div
                            key={opt.size}
                            onClick={() => setSelectedBallSize(opt.size)}
                            className={`cursor-pointer text-left p-3 rounded-xl border transition-all duration-200 flex flex-col justify-between group ${
                              isSelected
                                ? "bg-slate-900 border-teal-400 ring-2 ring-teal-400/40 shadow-lg shadow-teal-500/10"
                                : "bg-slate-900/60 border-slate-700/80 hover:bg-slate-900 hover:border-slate-500"
                            }`}
                          >
                            <div>
                              <div className="flex justify-between items-start gap-1 mb-1.5">
                                <span className="text-xs font-bold text-white group-hover:text-teal-200 transition-colors">⚪ {opt.label}</span>
                                {(isRec || isSelected) && (
                                  <Chip size="sm" color="primary" variant={isRec ? "solid" : "flat"} className="text-[10px] font-bold h-5 px-1">
                                    {isRec ? "★ Recommended" : "Selected"}
                                  </Chip>
                                )}
                              </div>
                              <p className="text-[11px] text-slate-400 mb-2 leading-snug">{opt.description}</p>
                              <div className="space-y-1 text-[11px] pt-1.5 border-t border-slate-800">
                                {[
                                  ["Class Rating:", opt.classRating, "font-semibold text-slate-200"],
                                  ["Max GTW Rating:", `${opt.maxGrossWeightLbs.toLocaleString()} lbs`, `font-bold ${underrated ? "text-rose-400" : "text-emerald-400"}`],
                                  ["Shank Size:", opt.shankDiameter, "text-slate-300"],
                                ].map(([k, v, cls]) => (
                                  <div key={k} className="flex justify-between">
                                    <span className="text-slate-400">{k}</span>
                                    <span className={cls}>{v}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                            {underrated && isSelected && (
                              <div className="mt-2.5 p-1.5 bg-rose-950/70 border border-rose-600/60 rounded text-[10px] text-rose-200 font-medium">
                                ⚠️ Underrated: Rated for {opt.maxGrossWeightLbs.toLocaleString()} lbs, but trailer is {trailerWeight.toLocaleString()} lbs!
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="mt-4 p-3 bg-slate-900/80 rounded-xl border border-slate-700 text-xs text-slate-300 leading-relaxed">
                    💡 <strong>How to measure:</strong> Park vehicle and trailer on level concrete. Level your trailer frame using the tongue jack and a bubble level. Measure from the ground to the bottom of the coupler. Then measure from the ground to the top inside edge of your vehicle receiver tube. The difference equals your required drop or rise.
                  </div>
                </SurfacePanel>
              </div>
            </Tab>
          </Tabs>
        </CardBody>
      </Card>
    </div>
  );
}
