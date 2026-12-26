"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, type MessageKey } from "@/app/lib/i18n";
import {
  comparePagePath,
  POPULAR_COMPARISONS,
  type CompareSlugTarget,
} from "@/app/lib/utils/VehicleSlugs";
import { TowIcon, type TowIconName } from "../primitives/TowIcons";
import {
  PRIMARY_CTA_CLASS,
  TelemetryPageHeader,
  TelemetrySelect,
} from "../primitives/TelemetryControls";

export interface ComparePickerMake {
  make: string;
  models: string[];
}

interface CompareHubClientProps {
  pickerMakes: ComparePickerMake[];
}

const CATEGORIES: {
  id: "half_ton" | "heavy_duty" | "midsize" | "suv" | "ev";
  icon: TowIconName;
}[] = [
  { id: "half_ton", icon: "truck" },
  { id: "heavy_duty", icon: "heavyTruck" },
  { id: "midsize", icon: "truck" },
  { id: "suv", icon: "suv" },
  { id: "ev", icon: "bolt" },
];

export default function CompareHubClient({ pickerMakes }: CompareHubClientProps) {
  const { t } = useLocale();
  const router = useRouter();

  const modelsByMake = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const item of pickerMakes) map.set(item.make, item.models);
    return map;
  }, [pickerMakes]);

  const [slot1Make, setSlot1Make] = useState("Ford");
  const [slot1Model, setSlot1Model] = useState("F-150");
  const [slot2Make, setSlot2Make] = useState("Toyota");
  const [slot2Model, setSlot2Model] = useState("Tundra");
  const [slot3Make, setSlot3Make] = useState("");
  const [slot3Model, setSlot3Model] = useState("");

  const handleMakeChange = (slot: 1 | 2 | 3, nextMake: string) => {
    const nextModels = modelsByMake.get(nextMake) || [];
    const firstModel = nextModels[0] || "";
    if (slot === 1) {
      setSlot1Make(nextMake);
      setSlot1Model(firstModel);
    } else if (slot === 2) {
      setSlot2Make(nextMake);
      setSlot2Model(firstModel);
    } else {
      setSlot3Make(nextMake);
      setSlot3Model(nextMake ? firstModel : "");
    }
  };

  const handleLaunch = (e: React.FormEvent) => {
    e.preventDefault();
    const targets: CompareSlugTarget[] = [];
    if (slot1Make && slot1Model) targets.push({ make: slot1Make, model: slot1Model });
    if (slot2Make && slot2Model) targets.push({ make: slot2Make, model: slot2Model });
    if (slot3Make && slot3Model) targets.push({ make: slot3Make, model: slot3Model });
    if (targets.length < 2) return;
    router.push(comparePagePath(targets));
  };

  const canSubmit = Boolean(slot1Make && slot1Model && slot2Make && slot2Model);

  return (
    <div className="space-y-8">
      <TelemetryPageHeader
        eyebrow={t("cmpPage.eyebrow")}
        title={t("cmpPage.hubTitle")}
        subtitle={t("cmpPage.hubSub")}
        provenance={t("discover.provenance")}
      />

      {/* Interactive 2-3 Vehicle Comparison Builder */}
      <form
        onSubmit={handleLaunch}
        className="rounded-2xl bg-surface border border-edge shadow-md p-5 sm:p-6 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-edge">
          <h2 className="text-base sm:text-lg font-extrabold text-ink flex items-center gap-2">
            <TowIcon name="scale" size={18} className="text-accent" />
            <span>{t("cmpPage.builderTitle")}</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              slot: 1 as const,
              num: "01",
              title: t("cmpPage.vehicleSlot", { n: 1 }),
              make: slot1Make,
              model: slot1Model,
              setModel: setSlot1Model,
            },
            {
              slot: 2 as const,
              num: "02",
              title: t("cmpPage.vehicleSlot", { n: 2 }),
              make: slot2Make,
              model: slot2Model,
              setModel: setSlot2Model,
            },
            {
              slot: 3 as const,
              num: "03",
              title: t("cmpPage.optionalSlot"),
              make: slot3Make,
              model: slot3Model,
              setModel: setSlot3Model,
            },
          ].map((cfg) => {
            const availModels = modelsByMake.get(cfg.make) || [];
            return (
              <div
                key={cfg.slot}
                className="rounded-xl bg-surface-deep border border-edge p-4 space-y-3"
              >
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center justify-center w-6 h-6 rounded-md font-mono text-[11px] font-black text-accent bg-teal-500/10 border border-teal-600/30">
                    {cfg.num}
                  </span>
                  <p className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                    {cfg.title}
                  </p>
                </div>
                <div className="space-y-2">
                  <TelemetrySelect
                    name={`slot${cfg.slot}Make`}
                    ariaLabel={`${cfg.title} ${t("cmpPage.selectMake")}`}
                    value={cfg.make}
                    onChange={(val) => handleMakeChange(cfg.slot, val)}
                  >
                    <option value="">{t("cmpPage.selectMake")}</option>
                    {pickerMakes.map((pm) => (
                      <option key={pm.make} value={pm.make}>
                        {pm.make}
                      </option>
                    ))}
                  </TelemetrySelect>

                  <TelemetrySelect
                    name={`slot${cfg.slot}Model`}
                    ariaLabel={`${cfg.title} ${t("cmpPage.selectModel")}`}
                    value={cfg.model}
                    disabled={!cfg.make}
                    onChange={(val) => cfg.setModel(val)}
                  >
                    <option value="">{t("cmpPage.selectModel")}</option>
                    {availModels.map((mdl) => (
                      <option key={mdl} value={mdl}>
                        {mdl}
                      </option>
                    ))}
                  </TelemetrySelect>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex justify-center sm:justify-end">
          <button
            type="submit"
            disabled={!canSubmit}
            className={`h-11 px-6 rounded-full text-sm font-bold disabled:opacity-50 cursor-pointer ${PRIMARY_CTA_CLASS}`}
          >
            {t("cmpPage.launchBtn")} →
          </button>
        </div>
      </form>

      {/* Curated Popular Matchups with Category Icons & VS Badges */}
      <section className="space-y-6">
        <h2 className="text-lg sm:text-xl font-extrabold text-ink text-center sm:text-left">
          {t("cmpPage.popularTitle")}
        </h2>
        <div className="space-y-6">
          {CATEGORIES.map((cat) => {
            const list = POPULAR_COMPARISONS.filter((c) => c.category === cat.id);
            if (!list.length) return null;
            return (
              <div key={cat.id} className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-ink-subtle flex items-center gap-2">
                  <TowIcon name={cat.icon} size={15} className="text-accent" />
                  <span>{t(`cmpPage.cat.${cat.id}` as MessageKey)}</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {list.map((cmp) => (
                    <Link
                      key={cmp.slug}
                      href={comparePagePath(cmp.items)}
                      className="group rounded-2xl bg-surface border border-edge hover:border-accent shadow-sm p-4 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    >
                      <article className="flex items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-1.5 text-sm font-extrabold text-ink group-hover:text-accent leading-snug transition-colors">
                          {cmp.items.map((item, idx) => (
                            <React.Fragment key={`${item.make}-${item.model}-${idx}`}>
                              {idx > 0 && (
                                <span className="px-1.5 py-0.5 rounded font-mono text-[10px] font-black text-accent bg-teal-500/10 border border-teal-600/30">
                                  VS
                                </span>
                              )}
                              <span>{item.make} {item.model}</span>
                            </React.Fragment>
                          ))}
                        </div>
                        <span aria-hidden="true" className="text-accent font-bold shrink-0">→</span>
                      </article>
                    </Link>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
