"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@heroui/react";
import { useLocale, type MessageKey } from "@/app/lib/i18n";
import {
  comparePagePath,
  POPULAR_COMPARISONS,
  type CompareSlugTarget,
} from "@/app/lib/utils/VehicleSlugs";

export interface ComparePickerMake {
  make: string;
  models: string[];
}

interface CompareHubClientProps {
  pickerMakes: ComparePickerMake[];
}

const CATEGORIES: ("half_ton" | "heavy_duty" | "midsize" | "suv" | "ev")[] = [
  "half_ton",
  "heavy_duty",
  "midsize",
  "suv",
  "ev",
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

  const handleMakeChange = (
    slot: 1 | 2 | 3,
    nextMake: string
  ) => {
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

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-wider text-accent">{t("cmpPage.eyebrow")}</p>
        <h1 className="text-2xl sm:text-4xl font-black text-ink tracking-tight">{t("cmpPage.hubTitle")}</h1>
        <p className="text-sm sm:text-base text-ink-muted max-w-3xl leading-relaxed">{t("cmpPage.hubSub")}</p>
      </header>

      {/* Interactive 2-3 Vehicle Comparison Builder */}
      <form
        onSubmit={handleLaunch}
        className="rounded-2xl bg-surface border border-edge shadow-md p-5 sm:p-6 space-y-5"
      >
        <h2 className="text-lg font-extrabold text-ink">{t("cmpPage.builderTitle")}</h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              slot: 1 as const,
              title: t("cmpPage.vehicleSlot", { n: 1 }),
              make: slot1Make,
              model: slot1Model,
              setModel: setSlot1Model,
              optional: false,
            },
            {
              slot: 2 as const,
              title: t("cmpPage.vehicleSlot", { n: 2 }),
              make: slot2Make,
              model: slot2Model,
              setModel: setSlot2Model,
              optional: false,
            },
            {
              slot: 3 as const,
              title: t("cmpPage.optionalSlot"),
              make: slot3Make,
              model: slot3Model,
              setModel: setSlot3Model,
              optional: true,
            },
          ].map((cfg) => {
            const availModels = modelsByMake.get(cfg.make) || [];
            return (
              <div key={cfg.slot} className="rounded-xl bg-surface-raised border border-edge p-4 space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-accent">{cfg.title}</p>
                <div className="space-y-2">
                  <select
                    aria-label={`${cfg.title} ${t("cmpPage.selectMake")}`}
                    value={cfg.make}
                    onChange={(e) => handleMakeChange(cfg.slot, e.target.value)}
                    className="w-full rounded-xl bg-surface border border-edge-strong px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-accent"
                  >
                    <option value="">{t("cmpPage.selectMake")}</option>
                    {pickerMakes.map((pm) => (
                      <option key={pm.make} value={pm.make}>
                        {pm.make}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label={`${cfg.title} ${t("cmpPage.selectModel")}`}
                    value={cfg.model}
                    disabled={!cfg.make}
                    onChange={(e) => cfg.setModel(e.target.value)}
                    className="w-full rounded-xl bg-surface border border-edge-strong px-3 py-2 text-sm text-ink disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-accent"
                  >
                    <option value="">{t("cmpPage.selectModel")}</option>
                    {availModels.map((mdl) => (
                      <option key={mdl} value={mdl}>
                        {mdl}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex justify-end">
          <Button
            type="submit"
            color="primary"
            radius="full"
            isDisabled={!slot1Make || !slot1Model || !slot2Make || !slot2Model}
            className="font-bold px-6 bg-accent text-white"
          >
            {t("cmpPage.launchBtn")} →
          </Button>
        </div>
      </form>

      {/* Curated Popular Matchups (clean auto-height cards — zero overlap) */}
      <section className="space-y-6">
        <h2 className="text-xl font-extrabold text-ink">{t("cmpPage.popularTitle")}</h2>
        <div className="space-y-6">
          {CATEGORIES.map((cat) => {
            const list = POPULAR_COMPARISONS.filter((c) => c.category === cat);
            if (!list.length) return null;
            return (
              <div key={cat} className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-ink-subtle">
                  {t(`cmpPage.cat.${cat}` as MessageKey)}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {list.map((cmp) => (
                    <Link
                      key={cmp.slug}
                      href={comparePagePath(cmp.items)}
                      className="group rounded-2xl bg-surface border border-edge hover:border-accent shadow-sm p-4 transition-colors flex items-center justify-between gap-3"
                    >
                      <span className="text-sm font-bold text-ink group-hover:text-accent leading-snug">
                        {cmp.items.map((i) => `${i.make} ${i.model}`).join(" vs ")}
                      </span>
                      <span aria-hidden="true" className="text-accent font-bold shrink-0">→</span>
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
