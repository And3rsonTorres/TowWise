"use client";
import React, { useState, useMemo } from "react";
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
import dynamic from "next/dynamic";
import QuickGuideButton from "./guides/QuickGuideModal";
import { useLocale, type MessageKey } from "@/app/lib/i18n";

const HitchLevelingDiagram = dynamic(() =>
  import("./HitchLevelingDiagram").then((m) => m.HitchLevelingDiagram),
);
import {
  GaugeProgressCard,
  HeightSliderTile,
  MetricTile,
  NumberFieldCard,
  SurfacePanel,
  statusToChipColor,
} from "../primitives/TelemetryPrimitives";

import { TowIcon, type TowIconName } from "../primitives/TowIcons";

interface TrailerAdvisorProps {
  maxTowingCapacity: number;
  vehicleName: string;
  scannedPayloadLbs?: number;
  initialTrailerWeight?: number;
  onTrailerWeightChange?: (lbs: number) => void;
}

const TRAILER_CATEGORIES: { titleKey: MessageKey; rangeKey: MessageKey; exKey: MessageKey; minWeight: number; maxWeight: number; icon: TowIconName }[] = [
  { titleKey: "advisor.cat1.title", rangeKey: "advisor.cat1.range", exKey: "advisor.cat1.ex", minWeight: 500, maxWeight: 2000, icon: "boat" },
  { titleKey: "advisor.cat2.title", rangeKey: "advisor.cat2.range", exKey: "advisor.cat2.ex", minWeight: 2001, maxWeight: 3500, icon: "camper" },
  { titleKey: "advisor.cat3.title", rangeKey: "advisor.cat3.range", exKey: "advisor.cat3.ex", minWeight: 3501, maxWeight: 5000, icon: "suv" },
  { titleKey: "advisor.cat4.title", rangeKey: "advisor.cat4.range", exKey: "advisor.cat4.ex", minWeight: 5001, maxWeight: 10000, icon: "trailer" },
  { titleKey: "advisor.cat5.title", rangeKey: "advisor.cat5.range", exKey: "advisor.cat5.ex", minWeight: 10001, maxWeight: 30000, icon: "heavyTruck" },
];

const HITCH_KEY_MAP = {
  "Class I": "c1",
  "Class II": "c2",
  "Class III": "c3",
  "Class IV": "c4",
  "Class V": "c5",
} as const;

const BALL_KEY_MAP: Record<BallDiameterSize, "small" | "std" | "heavy"> = {
  '1-7/8"': "small",
  '2"': "std",
  '2-5/16"': "heavy",
};

export default function TrailerAdvisor({
  maxTowingCapacity,
  vehicleName,
  scannedPayloadLbs,
  initialTrailerWeight,
  onTrailerWeightChange,
}: TrailerAdvisorProps) {
  const { t } = useLocale();
  const [activeTab, setActiveTab] = useState("compatibility");
  const defaultTrailerWeight =
    initialTrailerWeight && initialTrailerWeight > 0
      ? Math.round(initialTrailerWeight)
      : Math.round(maxTowingCapacity * 0.7);
  const estimatedPayload = useMemo(() => estimateVehiclePayload(vehicleName, maxTowingCapacity), [vehicleName, maxTowingCapacity]);
  const defaultMaxPayload = scannedPayloadLbs && scannedPayloadLbs > 0 ? scannedPayloadLbs : estimatedPayload;
  const [trailerWeightOverride, setTrailerWeightOverride] = useState<{ base: number; value: number } | null>(null);
  const [maxPayloadOverride, setMaxPayloadOverride] = useState<{ base: number; value: number } | null>(null);
  const trailerWeight = trailerWeightOverride?.base === defaultTrailerWeight ? trailerWeightOverride.value : defaultTrailerWeight;
  const maxPayload = maxPayloadOverride?.base === defaultMaxPayload ? maxPayloadOverride.value : defaultMaxPayload;
  const setTrailerWeight = (value: number) => {
    setTrailerWeightOverride({ base: defaultTrailerWeight, value });
    onTrailerWeightChange?.(value);
  };
  const setMaxPayload = (value: number) => setMaxPayloadOverride({ base: defaultMaxPayload, value });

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

  const hitchCode = HITCH_KEY_MAP[hitchClass.hitchClass];
  const hitchLabelLoc = t(`advisor.hitch.${hitchCode}.label` as MessageKey);
  const hitchRecvLoc = t(`advisor.hitch.${hitchCode}.recv` as MessageKey);
  const hitchDescLoc = t(`advisor.hitch.${hitchCode}.desc` as MessageKey);

  const eightyBadgeLoc = t(`advisor.eighty.${eighty.status}.badge` as MessageKey);
  const eightyAdviceLoc =
    eighty.status === "overloaded"
      ? t("advisor.eighty.overloaded.advice", { over: Math.max(0, eighty.testWeight - eighty.maxCapacity).toLocaleString() })
      : t(`advisor.eighty.${eighty.status}.advice` as MessageKey);

  const tongueBadgeLoc = t(`advisor.tongue.${tongue.status}.badge` as MessageKey);
  const tongueAdviceLoc = t(`advisor.tongue.${tongue.status}.advice` as MessageKey);

  const payloadBadgeLoc = t(`advisor.payload.${payload.status}.badge` as MessageKey);
  const payloadAdviceLoc = t(`advisor.payload.${payload.status}.advice` as MessageKey, {
    lbs: (payload.status === "overloaded" ? Math.abs(payload.remainingPayload) : payload.remainingPayload).toLocaleString(),
  });

  const mountNameLoc = useMemo(() => {
    if (hitchDrop.mountType === "level") return t("advisor.drop.level");
    const req = hitchDrop.requiredInches;
    if (hitchDrop.mountType === "drop") {
      if (req <= 2.5) return t("advisor.drop.dropFixed", { in: 2 });
      if (req <= 4.5) return t("advisor.drop.dropFixed", { in: 4 });
      if (req <= 6.5) return t("advisor.drop.dropFixed", { in: 6 });
      if (req <= 8.5) return t("advisor.drop.dropFixed", { in: 8 });
      return t("advisor.drop.dropDeep", { in: Math.round(req) });
    }
    if (req <= 2.5) return t("advisor.drop.riseFixed", { in: 2 });
    if (req <= 4.5) return t("advisor.drop.riseFixed", { in: 4 });
    return t("advisor.drop.riseDeep", { in: Math.round(req) });
  }, [hitchDrop.mountType, hitchDrop.requiredInches, t]);

  const stanceAdviceLoc =
    hitchDrop.trailerStance === "level"
      ? t("advisor.stance.level")
      : t(`advisor.stance.${hitchDrop.trailerStance}` as MessageKey, {
          diff: Math.abs(hitchDrop.difference),
          mount: mountNameLoc,
        });

  const payloadFields = [
    { label: t("advisor.field.adults"), value: adultCount, min: 1, max: 8, onChange: setAdultCount, helper: `= ${adultCount * 175} lbs` },
    { label: t("advisor.field.children"), value: childCount, min: 0, max: 6, onChange: setChildCount, helper: `= ${childCount * 80} lbs` },
    { label: t("advisor.field.cargo"), value: cargoWeight, min: 0, onChange: setCargoWeight, helper: t("advisor.field.cargoHelper") },
    { label: t("advisor.field.hitchGear"), value: hitchEquipmentWeight, min: 0, onChange: setHitchEquipmentWeight, helper: t("advisor.field.hitchHelper") },
  ];

  return (
    <div className="w-full">
      <Card className="bg-surface border border-edge shadow-md rounded-2xl">
        <CardHeader className="flex flex-col items-start gap-1 pb-2">
          <div className="flex items-center justify-between w-full">
            <div className="flex items-center gap-2.5">
              <TowIcon name="scale" size={22} className="text-accent" />
              <h3 className="text-xl md:text-2xl font-bold text-ink">{t("advisor.title")}</h3>
            </div>
            <Chip color="primary" variant="flat" size="sm" className="hidden sm:flex font-semibold">
              {t("advisor.badgeV3")}
            </Chip>
          </div>
          <p className="text-sm text-ink-muted">
            {t("advisor.subtitleFor")} <span className="text-teal-700 dark:text-teal-400 font-semibold">{vehicleName}</span>{" "}
            {t("advisor.ratedSuffix", { lbs: maxTowingCapacity.toLocaleString() })}
          </p>
        </CardHeader>

        <CardBody className="gap-6 pt-2">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <MetricTile
              label={t("advisor.safe80")}
              value={eighty.safetyCeiling.toLocaleString()}
              unit="lbs"
              valueClass="text-emerald-700 dark:text-emerald-400"
              badge={{ text: t("advisor.pctUsed", { pct: eighty.utilizationPercent }), color: statusToChipColor(eighty.status) }}
            />
            <MetricTile
              label={t("advisor.tongue12")}
              value={tongue.recommendedTongueWeight.toLocaleString()}
              unit="lbs"
              valueClass="text-sky-700 dark:text-sky-400"
              sub={t("advisor.safeSub", { min: tongue.minTongueWeight, max: tongue.maxTongueWeight })}
            />
            <MetricTile label={t("advisor.hitchClass")} value={hitchLabelLoc} valueClass="text-teal-700 dark:text-teal-400" sub={hitchRecvLoc} />
            <MetricTile
              label={t("advisor.payloadLeft")}
              value={payload.remainingPayload.toLocaleString()}
              unit="lbs"
              valueClass={payload.remainingPayload >= 0 ? "text-teal-700 dark:text-teal-400" : "text-rose-700 dark:text-rose-400"}
              badge={{ text: payload.status === "overloaded" ? t("advisor.overloaded") : t("advisor.pctUsed", { pct: payload.utilizationPercent }), color: statusToChipColor(payload.status) }}
            />
          </div>

          <Tabs
            selectedKey={activeTab}
            onSelectionChange={(key) => setActiveTab(String(key))}
            variant="solid"
            color="primary"
            className="w-full"
            classNames={{
              base: "w-full max-w-full",
              tabList: "bg-surface-deep border border-edge p-1.5 rounded-2xl w-full grid grid-cols-1 sm:grid-cols-2 lg:flex lg:flex-wrap gap-1 overflow-visible",
              cursor: "bg-primary shadow-md rounded-xl",
              tab: "font-semibold text-xs sm:text-sm py-2 px-2.5 sm:px-3 h-auto min-h-[38px] lg:flex-1 whitespace-normal text-center",
              tabContent: "text-ink-muted group-data-[selected=true]:text-white dark:group-data-[selected=true]:text-slate-950 whitespace-normal leading-snug",
            }}
          >
            <Tab key="compatibility" title={t("advisor.tab1")}>
              <div className="space-y-5 pt-3">
                <GaugeProgressCard
                  title={t("advisor.simTitle")}
                  statusText={eightyBadgeLoc}
                  statusColor={statusToChipColor(eighty.status)}
                  advice={eightyAdviceLoc}
                  inputLabel={t("advisor.trailerWtInput")}
                  inputValue={trailerWeight}
                  onInputChange={setTrailerWeight}
                  progressPercent={eighty.utilizationPercent}
                  barLabels={[
                    <span key="l">0 lbs</span>,
                    <span key="m" className="text-emerald-700 dark:text-emerald-400 font-semibold">{t("advisor.margin80Label", { lbs: eighty.safetyCeiling.toLocaleString() })}</span>,
                    <span key="r" className="text-orange-700 dark:text-orange-400 font-semibold">{t("advisor.rating100Label", { lbs: maxTowingCapacity.toLocaleString() })}</span>,
                  ]}
                  footerLeft={<>{t("advisor.simulating")} <strong className="text-ink">{trailerWeight.toLocaleString()} lbs</strong></>}
                  footerRight={<>{t("advisor.currentLoad")} <strong className="text-ink">{eighty.utilizationPercent}%</strong> {t("advisor.ofCapacity")}</>}
                />

                <div>
                  <h4 className="text-sm font-bold text-ink-muted uppercase tracking-wider mb-3">
                    {t("advisor.compatHeading", { lbs: maxTowingCapacity.toLocaleString() })}
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {TRAILER_CATEGORIES.map((cat) => {
                      const full = maxTowingCapacity >= cat.maxWeight;
                      const partial = !full && maxTowingCapacity >= cat.minWeight;
                      return (
                        <div
                          key={cat.titleKey}
                          className={`p-3 rounded-lg border flex flex-col justify-between ${
                            full ? "bg-surface-raised/40 border-edge-strong" : partial ? "bg-orange-50 dark:bg-orange-950/20 border-orange-300 dark:border-orange-700/50" : "bg-surface/30 border-edge/40 opacity-60"
                          }`}
                        >
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-semibold text-ink flex items-center gap-2 text-sm">
                              <TowIcon name={cat.icon} size={17} className="text-accent" />
                              <span>{t(cat.titleKey)}</span>
                            </span>
                            <Chip size="sm" color={full ? "success" : partial ? "warning" : "danger"} variant="flat">
                              {full ? t("advisor.fullyCompat") : partial ? t("advisor.lightModels") : t("advisor.exceedsCap")}
                            </Chip>
                          </div>
                          <p className="text-xs text-teal-700 dark:text-teal-400 font-medium">{t(cat.rangeKey)}</p>
                          <p className="text-xs text-ink-muted mt-1 leading-relaxed">{t(cat.exKey)}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </Tab>

            <Tab key="tongue_hitch" title={t("advisor.tab2")}>
              <div className="space-y-5 pt-3">
                <SurfacePanel>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <h4 className="text-base font-bold text-ink flex items-center gap-2">
                      <TowIcon name="target" size={18} className="text-accent" />
                      <span>{t("advisor.tongueRange")}</span>
                    </h4>
                    <div className="flex items-center gap-2">
                      <QuickGuideButton guideId="tongue-sway" label={t("advisor.swayGuide")} compact />
                      <Chip color={statusToChipColor(tongue.status)} variant="flat" size="sm" className="font-semibold">
                        {tongueBadgeLoc}
                      </Chip>
                    </div>
                  </div>
                  <p className="text-xs text-ink-muted leading-relaxed mb-4">{tongueAdviceLoc}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <MetricTile align="center" tone="dark" label={t("advisor.min10")} value={`${tongue.minTongueWeight.toLocaleString()} lbs`} valueClass="text-orange-700 dark:text-orange-400" sub={t("advisor.min10Sub")} />
                    <MetricTile align="center" tone="emerald" label={t("advisor.rec12")} labelClass="text-emerald-700 dark:text-emerald-300" value={`${tongue.recommendedTongueWeight.toLocaleString()} lbs`} valueClass="text-emerald-700 dark:text-emerald-400" sub={t("advisor.rec12Sub")} />
                    <MetricTile align="center" tone="dark" label={t("advisor.max15")} value={`${tongue.maxTongueWeight.toLocaleString()} lbs`} valueClass="text-sky-700 dark:text-sky-400" sub={t("advisor.max15Sub")} />
                  </div>
                </SurfacePanel>

                <SurfacePanel>
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="text-base font-bold text-ink flex items-center gap-2">
                      <TowIcon name="hitch" size={18} className="text-accent" />
                      <span>{t("advisor.hitchReq")}: {hitchLabelLoc}</span>
                    </h4>
                    <Chip color="primary" variant="flat" size="sm" className="font-semibold">{hitchRecvLoc}</Chip>
                  </div>
                  <p className="text-xs text-ink-muted leading-relaxed mb-4">{hitchDescLoc}</p>
                  <div className="grid grid-cols-2 gap-3">
                    <MetricTile tone="dark" size="sm" label={t("advisor.hitchGtw")} value={`${hitchClass.maxGrossTrailerWeight.toLocaleString()} lbs`} />
                    <MetricTile tone="dark" size="sm" label={t("advisor.hitchTw")} value={`${hitchClass.maxTongueWeight.toLocaleString()} lbs`} />
                  </div>
                </SurfacePanel>
              </div>
            </Tab>

            <Tab key="payload" title={t("advisor.tab3")}>
              <div className="space-y-5 pt-3">
                <GaugeProgressCard
                  title={
                    <span className="inline-flex items-center gap-2">
                      <TowIcon name="cargo" size={18} className="text-accent" />
                      <span>{t("advisor.payloadTitle")}</span>
                    </span>
                  }
                  statusText={payloadBadgeLoc}
                  statusColor={statusToChipColor(payload.status)}
                  advice={payloadAdviceLoc}
                  extraAction={<QuickGuideButton guideId="payload-trap" label={t("advisor.payloadGuide")} compact />}
                  inputLabel={t("advisor.doorPayloadInput")}
                  inputDescription={t("advisor.doorPayloadDesc")}
                  inputValue={maxPayload}
                  inputMin={1}
                  onInputChange={setMaxPayload}
                  progressPercent={payload.utilizationPercent}
                  barLabels={[
                    <span key="l">0 lbs</span>,
                    <span key="m">{t("advisor.totalLoad")} <strong className="text-ink">{payload.totalLoad.toLocaleString()} lbs</strong></span>,
                    <span key="r" className="text-orange-700 dark:text-orange-400 font-semibold">{t("advisor.gvwrLimit", { lbs: maxPayload.toLocaleString() })}</span>,
                  ]}
                  footerLeft={
                    <>
                      {t("advisor.remainingHeadroom")}{" "}
                      <strong className={payload.remainingPayload >= 0 ? "text-emerald-700 dark:text-emerald-400" : "text-rose-700 dark:text-rose-400"}>
                        {payload.remainingPayload.toLocaleString()} lbs
                      </strong>
                    </>
                  }
                  footerRight={<>{t("advisor.utilization")} <strong className="text-ink">{payload.utilizationPercent}%</strong></>}
                />

                <div className="bg-surface-raised/40 p-4 rounded-xl border border-edge-strong/80">
                  <h4 className="text-xs uppercase font-bold tracking-wider text-ink-muted mb-3">
                    {t("advisor.payloadBreakdownTitle")}
                  </h4>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {payloadFields.map((f) => (
                      <NumberFieldCard key={f.label} {...f} />
                    ))}
                  </div>
                  <div className="mt-3 p-2.5 bg-blue-50 dark:bg-blue-950/30 border border-blue-300 dark:border-blue-800/40 rounded-lg text-xs text-blue-700 dark:text-blue-200 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5">
                      <TowIcon name="link" size={14} />
                      <span>{t("advisor.tongueSynced")} <strong className="text-ink">{tongue.recommendedTongueWeight.toLocaleString()} lbs</strong></span>
                    </span>
                    <span className="text-[10px] text-blue-700 dark:text-blue-300">{t("advisor.syncedFromTabs")}</span>
                  </div>
                </div>
              </div>
            </Tab>

            <Tab key="hitch_drop" title={t("advisor.tab4")}>
              <div className="space-y-5 pt-3">
                <SurfacePanel>
                  <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3 mb-4">
                    <div>
                      <h4 className="text-base font-bold text-ink flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-2">
                          <TowIcon name="ruler" size={18} className="text-accent" />
                          <span>{t("advisor.ballMountReq")}</span>
                        </span>
                        <Chip color={statusToChipColor(hitchDrop.mountType)} variant="flat" size="sm" className="font-bold text-sm">
                          {mountNameLoc}
                        </Chip>
                      </h4>
                      <p className="text-xs text-ink-muted mt-1 leading-relaxed">{stanceAdviceLoc}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 bg-surface/80 px-3 py-2 rounded-xl border border-edge-strong">
                      <span className="text-xs text-ink-subtle font-semibold">{t("advisor.hitchBallSize")}</span>
                      <Chip color="primary" variant="solid" size="sm" className="font-extrabold text-sm">{t("advisor.ballSuffix", { size: activeBallSize })}</Chip>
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
                      label={t("advisor.hitchH")}
                      value={hitchHeight}
                      defaultValue={defaultHitchHeight}
                      defaultTag={t("advisor.defaultTag", { val: defaultHitchHeight })}
                      min={10}
                      max={32}
                      color="primary"
                      badgeClass="text-sky-700 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/60 border-sky-300 dark:border-sky-800/60"
                      resetClass="text-sky-700 dark:text-sky-400 hover:text-sky-700 dark:text-sky-300"
                      helper={t("advisor.hitchHelper")}
                      onChange={setHitchHeight}
                    />
                    <HeightSliderTile
                      label={t("advisor.couplerC")}
                      value={couplerHeight}
                      defaultValue={17}
                      defaultTag={t("advisor.stdTag")}
                      min={10}
                      max={30}
                      color="success"
                      badgeClass="text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-800/60"
                      resetClass="text-emerald-700 dark:text-emerald-400 hover:text-emerald-700 dark:text-emerald-300"
                      helper={t("advisor.couplerHelper")}
                      onChange={setCouplerHeight}
                    />
                    <SurfacePanel variant="subtle" className="flex flex-col justify-between">
                      <div>
                        <div className="flex justify-between items-center mb-1">
                          <label className="text-xs font-semibold text-ink-muted">{t("advisor.squatTitle")}</label>
                          <span className="text-[10px] text-ink-subtle">{t("advisor.squatSub")}</span>
                        </div>
                        <span className="text-[10px] text-ink-subtle block mb-2">{t("advisor.squatNote")}</span>
                      </div>
                      <Button
                        size="sm"
                        variant={accountForSquat ? "solid" : "bordered"}
                        color={accountForSquat ? "primary" : "default"}
                        onPress={() => setAccountForSquat(!accountForSquat)}
                        className="w-full text-xs font-semibold"
                      >
                        {accountForSquat ? t("advisor.squatOn") : t("advisor.squatOff")}
                      </Button>
                    </SurfacePanel>
                  </div>

                  <div className="mt-4 pt-4 border-t border-edge-strong/80">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 mb-3">
                      <div>
                        <h5 className="text-sm font-bold text-ink flex items-center gap-2">
                          <span className="inline-flex items-center gap-1.5">
                            <TowIcon name="hitchBall" size={16} className="text-accent" />
                            <span>{t("advisor.hitchBallSize")}</span>
                          </span>
                          <Chip size="sm" variant="flat" color="primary" className="font-bold text-xs">{t("advisor.ballActive", { size: activeBallSize })}</Chip>
                        </h5>
                        <p className="text-xs text-ink-muted mt-0.5">
                          {t("advisor.ballDesc")}
                        </p>
                      </div>
                      {selectedBallSize && selectedBallSize !== hitchDrop.ballDiameterRecommendation && (
                        <Button size="sm" variant="light" color="primary" className="text-xs h-7 font-semibold" onPress={() => setSelectedBallSize(null)}>
                          {t("advisor.autoMatch", { size: hitchDrop.ballDiameterRecommendation })}
                        </Button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {HITCH_BALL_SIZE_OPTIONS.map((opt) => {
                        const isSelected = opt.size === activeBallSize;
                        const isRec = opt.size === hitchDrop.ballDiameterRecommendation;
                        const underrated = trailerWeight > opt.maxGrossWeightLbs;
                        const bk = BALL_KEY_MAP[opt.size];
                        return (
                          <button
                            key={opt.size}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => setSelectedBallSize(opt.size)}
                            className={`cursor-pointer text-left p-3 rounded-xl border transition-all duration-200 flex flex-col justify-between group focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                              isSelected
                                ? "bg-surface border-teal-400 ring-2 ring-teal-400/40 shadow-lg shadow-teal-500/10"
                                : "bg-surface/60 border-edge-strong/80 hover:bg-surface hover:border-slate-500"
                            }`}
                          >
                            <div className="w-full">
                              <div className="flex justify-between items-start gap-1 mb-1.5">
                                <span className="text-xs font-bold text-ink group-hover:text-teal-700 dark:text-teal-200 transition-colors inline-flex items-center gap-1.5">
                                  <TowIcon name="hitchBall" size={14} className="text-accent" />
                                  <span>{t(`advisor.ball.${bk}.label` as MessageKey)}</span>
                                </span>
                                {(isRec || isSelected) && (
                                  <Chip size="sm" color="primary" variant={isRec ? "solid" : "flat"} className="text-[10px] font-bold h-5 px-1">
                                    {isRec ? t("advisor.recommended") : t("advisor.selected")}
                                  </Chip>
                                )}
                              </div>
                              <p className="text-[11px] text-ink-subtle mb-2 leading-snug">{t(`advisor.ball.${bk}.desc` as MessageKey)}</p>
                              <div className="space-y-1 text-[11px] pt-1.5 border-t border-edge">
                                {[
                                  [t("advisor.classRating"), t(`advisor.ball.${bk}.class` as MessageKey), "font-semibold text-ink-muted"],
                                  [t("advisor.maxGtwRating"), `${opt.maxGrossWeightLbs.toLocaleString()} lbs`, `font-bold ${underrated ? "text-rose-700 dark:text-rose-400" : "text-emerald-700 dark:text-emerald-400"}`],
                                  [t("advisor.shankSize"), t(`advisor.ball.${bk}.shank` as MessageKey), "text-ink-muted"],
                                ].map(([k, v, cls]) => (
                                  <div key={k} className="flex justify-between">
                                    <span className="text-ink-subtle">{k}</span>
                                    <span className={cls}>{v}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                            {underrated && isSelected && (
                              <div className="mt-2.5 w-full p-1.5 bg-rose-50 dark:bg-rose-950/70 border border-rose-600/60 rounded text-[10px] text-rose-700 dark:text-rose-200 font-medium flex items-start gap-1.5">
                                <TowIcon name="alert" size={13} className="mt-0.5" />
                                <span>{t("advisor.underrated", { max: opt.maxGrossWeightLbs.toLocaleString(), gtw: trailerWeight.toLocaleString() })}</span>
                              </div>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="mt-4 p-3 bg-surface/80 rounded-xl border border-edge-strong text-xs text-ink-muted leading-relaxed flex items-start gap-2">
                    <TowIcon name="bulb" size={15} className="text-accent mt-0.5" />
                    <span><strong>{t("advisor.howToMeasureLabel")}</strong> {t("advisor.howToMeasureText")}</span>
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
