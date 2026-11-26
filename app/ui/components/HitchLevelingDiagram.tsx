"use client";

import React, { useState } from "react";
import { Chip, Button, Slider } from "@heroui/react";
import {
  HitchDropResult,
  VehicleBodyType,
  BallDiameterSize,
  DEFAULT_VEHICLE_GEOMETRY,
  calculateWdhTransfer,
  WdhTransferResult,
} from "@/app/lib/utils/HitchDropCalculator";
import QuickGuideButton from "./guides/QuickGuideModal";

interface HitchLevelingDiagramProps {
  vehicleName: string;
  vehicleBodyType: VehicleBodyType;
  hitchDropResult: HitchDropResult;
  ballSize?: BallDiameterSize;
  grossTrailerWeight?: number;
  tongueWeight?: number;
}

export const HitchLevelingDiagram: React.FC<HitchLevelingDiagramProps> = ({
  vehicleName,
  vehicleBodyType,
  hitchDropResult,
  ballSize,
  grossTrailerWeight,
  tongueWeight,
}) => {
  // Toggle between previewing the corrected level stance vs the uncorrected tilted stance
  const [showCorrected, setShowCorrected] = useState<boolean>(true);

  // Dynamic Hitch Ball Radius based on selected or recommended diameter
  const effectiveBallSize = ballSize || hitchDropResult.ballDiameterRecommendation;
  const ballR = effectiveBallSize === '1-7/8"' ? 5.2 : effectiveBallSize === '2-5/16"' ? 7.8 : 6.5;

  // WDH State & Geometry
  const defaultGeometry = DEFAULT_VEHICLE_GEOMETRY[vehicleBodyType] || {
    wheelbaseInches: 145,
    rearOverhangInches: 48,
  };
  const [wdhEnabled, setWdhEnabled] = useState<boolean>(false);
  const [falrPercent, setFalrPercent] = useState<number>(50); // Default 50% optimal SAE target
  const [customWheelbase, setCustomWheelbase] = useState<number>(defaultGeometry.wheelbaseInches);
  const [customOverhang, setCustomOverhang] = useState<number>(defaultGeometry.rearOverhangInches);
  const [showAdvancedGeometry, setShowAdvancedGeometry] = useState<boolean>(false);

  const effectiveTW =
    tongueWeight && tongueWeight > 0 ? tongueWeight : Math.round((grossTrailerWeight || 4500) * 0.12);
  const effectiveGTW = grossTrailerWeight || 4500;
  const isWdhRecommended = effectiveGTW >= 5000 || effectiveTW >= 500;

  // WDH Weight Transfer Calculation
  const wdhTransfer: WdhTransferResult = calculateWdhTransfer({
    tongueWeight: effectiveTW,
    wheelbaseInches: customWheelbase,
    rearOverhangInches: customOverhang,
    falrPercent: wdhEnabled ? falrPercent : 0,
    initialSquatInches: hitchDropResult.squatInches || 1.25,
  });

  // Dynamic squat recovery when WDH spring bars are tensioned
  const dynamicSquatRecovery = wdhEnabled ? wdhTransfer.squatRecoveryInches : 0;
  const activeEffectiveHitchHeight = Number(
    (hitchDropResult.effectiveHitchHeight + dynamicSquatRecovery).toFixed(2)
  );

  // Ground plane is Y = 135 in our 620x160 canvas
  const groundY = 135;
  const simHitchY = Number((groundY - activeEffectiveHitchHeight * 2.6).toFixed(1));
  const simCouplerLevelY = Number((groundY - hitchDropResult.trailerCouplerHeight * 2.6).toFixed(1));

  // If uncorrected (straight line without drop/rise), coupler is forced to hitch height
  const simCouplerY = showCorrected ? simCouplerLevelY : simHitchY;

  // Trailer axle center (Single Axle)
  const axleX = 415;
  const axleY = groundY - 17; // wheel radius ~17

  // Calculate tilt angle in degrees if uncorrected
  const heightDifference = activeEffectiveHitchHeight - hitchDropResult.trailerCouplerHeight;
  const uncorrectedAngleDeg = Number((-heightDifference * 1.6).toFixed(1));
  const trailerRotationAngle = showCorrected ? 0 : uncorrectedAngleDeg;

  // Vehicle type display label
  const vehicleTypeLabel =
    vehicleBodyType === "truck"
      ? "Pickup Truck"
      : vehicleBodyType === "suv"
      ? "Full-Size SUV"
      : vehicleBodyType === "van"
      ? "Passenger / Cargo Van"
      : "Crossover / Car";

  return (
    <div className="bg-slate-950/80 p-4 sm:p-5 rounded-xl border border-slate-800 shadow-xl mb-4">
      {/* Header controls & stance badges */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-3 pb-3 border-b border-slate-800/80">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs uppercase font-extrabold tracking-wider text-slate-300">
              Vehicle & Trailer Stance Simulation
            </span>
            <Chip size="sm" variant="flat" color="primary" className="text-[11px] font-bold">
              {vehicleTypeLabel}
            </Chip>
            <Chip size="sm" variant="flat" color="warning" className="text-[11px] font-bold">
              {effectiveBallSize} Ball
            </Chip>
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Physics-accurate leveling model with pivot rotation around trailer axle
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <QuickGuideButton guideId="hitch-wdh" label="Measure & WDH Guide" compact />
          {hitchDropResult.mountType !== "level" && (
            <Button
              size="sm"
              variant={showCorrected ? "solid" : "bordered"}
              color={showCorrected ? "primary" : "warning"}
              className="text-xs font-semibold h-7 px-2.5"
              onPress={() => setShowCorrected(!showCorrected)}
            >
              {showCorrected ? "Showing: Corrected (Level)" : "Showing: Uncorrected (Tilted)"}
            </Button>
          )}

          <Chip
            size="sm"
            variant="dot"
            color={
              (showCorrected || hitchDropResult.trailerStance === "level")
                ? "success"
                : hitchDropResult.trailerStance === "nose_high"
                ? "warning"
                : "danger"
            }
            className="text-xs font-semibold"
          >
            {showCorrected || hitchDropResult.trailerStance === "level"
              ? "Level Towing (Optimal)"
              : hitchDropResult.trailerStance === "nose_high"
              ? "Nose-High Warning"
              : "Nose-Low Warning"}
          </Chip>
        </div>
      </div>

      {/* SVG Diagram Canvas */}
      <div className="w-full flex justify-center py-1 overflow-x-auto">
        <svg
          viewBox="0 0 620 160"
          className="w-full max-w-2xl h-36 sm:h-44 overflow-visible select-none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            {/* Linear gradients for realistic metallic finishes */}
            <linearGradient id="overlandVehGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#2D3A2D" />
              <stop offset="100%" stopColor="#182218" />
            </linearGradient>

            <linearGradient id="truckBodyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#2D3A2D" />
              <stop offset="100%" stopColor="#182218" />
            </linearGradient>

            <linearGradient id="trailerUpperGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FEFCE8" />
              <stop offset="100%" stopColor="#FEF3C7" />
            </linearGradient>

            <linearGradient id="trailerStripeGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#D97706" />
            </linearGradient>

            <linearGradient id="trailerRockGuard" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#475569" />
              <stop offset="100%" stopColor="#1E293B" />
            </linearGradient>

            <linearGradient id="chromeBallGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="50%" stopColor="#CBD5E1" />
              <stop offset="100%" stopColor="#64748B" />
            </linearGradient>

            <linearGradient id="tireGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#334155" />
              <stop offset="100%" stopColor="#0F172A" />
            </linearGradient>

            <linearGradient id="springBarGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#0F172A" />
              <stop offset="45%" stopColor="#475569" />
              <stop offset="100%" stopColor="#0284C7" />
            </linearGradient>
          </defs>

          {/* 1. Ground Surface Line */}
          <line x1="10" y1={groundY} x2="610" y2={groundY} stroke="#475569" strokeWidth="2.5" strokeDasharray="6 4" />
          <text x="575" y={groundY + 14} fill="#64748B" fontSize="9" fontWeight="bold">GROUND</text>

          {/* 2. Vehicle Rear Profile (Left) */}
          <g id="vehicle-rear-profile">
            {/* Vehicle Rear Tire (Centered at X=75, Y=117 with ground contact at 135) */}
            <circle cx="75" cy={groundY - 18} r="18" fill="url(#tireGrad)" stroke="#1E293B" strokeWidth="2.5" />
            <circle cx="75" cy={groundY - 18} r="10" fill="#334155" stroke="#F59E0B" strokeWidth="1.5" />
            <circle cx="75" cy={groundY - 18} r="4" fill="#0F172A" />
            {/* Beadlock wheel lug nuts */}
            <circle cx="72" cy={groundY - 21} r="1" fill="#CBD5E1" />
            <circle cx="78" cy={groundY - 21} r="1" fill="#CBD5E1" />
            <circle cx="72" cy={groundY - 15} r="1" fill="#CBD5E1" />
            <circle cx="78" cy={groundY - 15} r="1" fill="#CBD5E1" />

            {/* Vehicle Body Tailored to Type */}
            {vehicleBodyType === "truck" ? (
              <g id="truck-body">
                {/* Tactical Bed Rack */}
                <rect x="25" y="44" width="75" height="4" rx="1" fill="#334155" />
                <line x1="35" y1="48" x2="35" y2="65" stroke="#334155" strokeWidth="3" />
                <line x1="90" y1="48" x2="90" y2="65" stroke="#334155" strokeWidth="3" />
                {/* Truck Bed & Wheel Arch (Centered at X=75) */}
                <path
                  d={`M 10 65 L 122 65 L 122 110 L 99 110 A 24 24 0 0 0 51 110 L 10 110 Z`}
                  fill="url(#overlandVehGrad)"
                  stroke="#182218"
                  strokeWidth="2"
                />
                {/* Wheel Arch Fender Flare */}
                <path d="M 101 110 A 26 26 0 0 0 49 110" fill="none" stroke="#0F172A" strokeWidth="3" />
                {/* Tailgate Panel Indent */}
                <line x1="114" y1="68" x2="114" y2="106" stroke="#182218" strokeWidth="1.5" />
                <rect x="110" y="78" width="6" height="5" rx="1" fill="#0F172A" /> {/* Handle */}
                {/* Truck Bed Top Rail */}
                <rect x="10" y="62" width="114" height="4" rx="1" fill="#0F172A" />
                {/* Red Tail Lamp */}
                <rect x="118" y="70" width="5" height="18" rx="1.5" fill="#EF4444" stroke="#991B1B" strokeWidth="1" />
                <rect x="118" y="88" width="5" height="6" rx="1" fill="#F8FAFC" /> {/* Reverse Light */}
                {/* High-Clearance Bumper with Red Recovery Shackle */}
                <rect x="112" y="108" width="16" height="12" rx="2" fill="#0F172A" stroke="#475569" strokeWidth="1.5" />
                <circle cx="120" cy="118" r="2.5" fill="#EF4444" stroke="#991B1B" strokeWidth="1" />
                <text x="20" y="85" fill="#86EFAC" fontSize="8" fontWeight="extrabold" opacity="0.6">OVERLAND 4X4</text>
              </g>
            ) : vehicleBodyType === "suv" ? (
              <g id="suv-body">
                {/* Overland Roof Basket */}
                <rect x="18" y="38" width="82" height="4" rx="1" fill="#475569" />
                <rect x="28" y="42" width="5" height="4" fill="#334155" />
                <rect x="85" y="42" width="5" height="4" fill="#334155" />
                {/* SUV Rear Cargo Cabin & Centered Wheel Arch at X=75 */}
                <path
                  d={`M 10 44 L 98 44 L 118 70 L 122 110 L 99 110 A 24 24 0 0 0 51 110 L 10 110 Z`}
                  fill="url(#overlandVehGrad)"
                  stroke="#182218"
                  strokeWidth="2"
                />
                {/* Wheel Arch Fender Flare */}
                <path d="M 101 110 A 26 26 0 0 0 49 110" fill="none" stroke="#0F172A" strokeWidth="3" />
                {/* Tinted Rear Windshield */}
                <polygon points="50,47 95,47 114,69 50,69" fill="#0F172A" stroke="#334155" strokeWidth="1" />
                {/* LED Horizontal Tail Lamp */}
                <rect x="114" y="74" width="8" height="12" rx="1.5" fill="#EF4444" stroke="#991B1B" strokeWidth="1" />
                {/* High-Clearance Bumper with Recovery Shackle */}
                <rect x="114" y="108" width="14" height="12" rx="2" fill="#0F172A" stroke="#475569" strokeWidth="1.5" />
                <circle cx="121" cy="118" r="2.5" fill="#EF4444" stroke="#991B1B" strokeWidth="1" />
                <text x="20" y="85" fill="#86EFAC" fontSize="8" fontWeight="extrabold" opacity="0.6">OVERLAND SUV</text>
              </g>
            ) : vehicleBodyType === "van" ? (
              <g id="van-body">
                {/* Van Tall Boxy Rear Cabin with Centered Arch at X=75 */}
                <path
                  d={`M 10 35 L 115 35 L 122 45 L 122 110 L 99 110 A 24 24 0 0 0 51 110 L 10 110 Z`}
                  fill="url(#overlandVehGrad)"
                  stroke="#182218"
                  strokeWidth="2"
                />
                <path d="M 101 110 A 26 26 0 0 0 49 110" fill="none" stroke="#0F172A" strokeWidth="3" />
                {/* Dual Barn Doors Split Line */}
                <line x1="85" y1="38" x2="85" y2="110" stroke="#182218" strokeWidth="1.5" strokeDasharray="4 2" />
                {/* Rear Window */}
                <rect x="35" y="42" width="75" height="26" rx="2" fill="#0F172A" stroke="#334155" strokeWidth="1" />
                {/* Tall Vertical Tail Light Column */}
                <rect x="118" y="55" width="5" height="35" rx="1" fill="#EF4444" stroke="#991B1B" strokeWidth="1" />
                {/* Step Bumper */}
                <rect x="112" y="110" width="16" height="12" rx="2" fill="#0F172A" stroke="#475569" strokeWidth="1.5" />
                <text x="20" y="85" fill="#86EFAC" fontSize="8" fontWeight="extrabold" opacity="0.6">CARGO VAN</text>
              </g>
            ) : (
              <g id="crossover-body">
                {/* Crossover Fastback Rear with Centered Arch at X=75 */}
                <path
                  d={`M 10 52 L 85 52 L 115 78 L 122 110 L 99 110 A 24 24 0 0 0 51 110 L 10 110 Z`}
                  fill="url(#overlandVehGrad)"
                  stroke="#182218"
                  strokeWidth="2"
                />
                <path d="M 101 110 A 26 26 0 0 0 49 110" fill="none" stroke="#0F172A" strokeWidth="3" />
                {/* Rear Hatch Glass */}
                <polygon points="45,55 83,55 110,76 45,76" fill="#0F172A" stroke="#334155" strokeWidth="1" />
                {/* Tail Light */}
                <rect x="115" y="78" width="7" height="10" rx="1" fill="#EF4444" stroke="#991B1B" strokeWidth="1" />
                {/* Rear Lower Diffuser */}
                <rect x="114" y="110" width="12" height="10" rx="2" fill="#0F172A" stroke="#475569" strokeWidth="1.5" />
                <text x="20" y="95" fill="#86EFAC" fontSize="7" fontWeight="extrabold" opacity="0.6">CROSSOVER</text>
              </g>
            )}

            {/* Vehicle Receiver Tube (Hitch Height H) */}
            <rect
              x="118"
              y={simHitchY - 6}
              width="24"
              height="14"
              rx="2"
              fill="#1E293B"
              stroke="#0284C7"
              strokeWidth="2"
            />
            {/* Receiver Collar Lip */}
            <rect x="139" y={simHitchY - 8} width="4" height="18" rx="1" fill="#38BDF8" />
            {/* Receiver Measurement Label */}
            <text x="75" y={simHitchY - 10} fill="#38BDF8" fontSize="9" fontWeight="extrabold">
              Hitch {hitchDropResult.effectiveHitchHeight}&quot;
            </text>
            <line x1="120" y1={simHitchY} x2="120" y2={groundY} stroke="#0284C7" strokeWidth="1" strokeDasharray="2 2" />
          </g>

          {/* 3. Ball Mount & Hitch Connection */}
          <g id="hitch-connection">
            {wdhEnabled ? (
              // Weight Distribution Hitch (WDH) Trunnion Assembly with Dynamic Tension Flex
              <g id="wdh-trunnion-assembly">
                {/* Heavy Duty Adjustable WDH Shank */}
                <path
                  d={`M 124 ${simHitchY} L 148 ${simHitchY} L 148 ${simCouplerY + 2} L 168 ${simCouplerY + 2}`}
                  fill="none"
                  stroke="#334155"
                  strokeWidth="7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {/* Forged WDH Head Unit with tilt adjustment holes */}
                <rect
                  x="146"
                  y={simCouplerY - 8}
                  width="20"
                  height="22"
                  rx="3"
                  fill="#1E293B"
                  stroke="#0284C7"
                  strokeWidth="1.5"
                />
                <circle cx="151" cy={simCouplerY - 2} r="2" fill="#94A3B8" />
                <circle cx="151" cy={simCouplerY + 6} r="2" fill="#94A3B8" />
                {/* Trunnion Socket Pivot Pin */}
                <circle cx="159" cy={simCouplerY + 5} r="3" fill="#F59E0B" />

                {/* Hitch Ball Platform & Chrome Ball */}
                <rect x="162" y={simCouplerY - 3} width="14" height="4" rx="1" fill="#CBD5E1" />
                <circle
                  cx="170"
                  cy={simCouplerY - ballR - 1}
                  r={ballR}
                  fill="url(#chromeBallGrad)"
                  stroke="#64748B"
                  strokeWidth="1"
                />

                {/* Forged Steel Trunnion Spring Bar with dynamic tension flex */}
                {(() => {
                  const flexArch = Number(((falrPercent / 100) * 4.5).toFixed(1));
                  return (
                    <g id="trunnion-spring-bar">
                      {/* Bar tension flex curve / subtle glow */}
                      <path
                        d={`M 159 ${simCouplerY + 5} Q 195 ${simCouplerY + 16 - flexArch} 234 ${simCouplerY + 12}`}
                        fill="none"
                        stroke="#38BDF8"
                        strokeWidth={falrPercent > 75 ? "5.5" : "4.5"}
                        strokeLinecap="round"
                        opacity="0.35"
                      />
                      <path
                        d={`M 159 ${simCouplerY + 5} Q 195 ${simCouplerY + 16 - flexArch} 234 ${simCouplerY + 12}`}
                        fill="none"
                        stroke="url(#springBarGrad)"
                        strokeWidth="3.5"
                        strokeLinecap="round"
                      />
                      {/* Rigid Friction L-Bracket on Trailer A-Frame at X=232 */}
                      <rect
                        x="230"
                        y={simCouplerY + 4}
                        width="6"
                        height="18"
                        rx="1"
                        fill="#334155"
                        stroke="#F59E0B"
                        strokeWidth="1"
                      />
                      <line
                        x1="228"
                        y1={simCouplerY + 15}
                        x2="238"
                        y2={simCouplerY + 15}
                        stroke="#F59E0B"
                        strokeWidth="2.5"
                      />
                      <circle cx="228" cy={simCouplerY + 15} r="2" fill="#EF4444" />
                      {/* Friction Sway Pad */}
                      <rect x="231" y={simCouplerY + 11} width="4" height="2" fill="#38BDF8" />
                    </g>
                  );
                })()}
              </g>
            ) : showCorrected ? (
              // Corrected: Uses recommended Drop or Rise Shank
              hitchDropResult.mountType === "drop" ? (
                <g id="drop-shank">
                  {/* Shank Bar from Receiver */}
                  <path
                    d={`M 124 ${simHitchY} L 150 ${simHitchY} L 150 ${simCouplerY} L 172 ${simCouplerY}`}
                    fill="none"
                    stroke="#F59E0B"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {/* Welded Gusset Plate */}
                  <polygon points={`150,${simHitchY} 150,${simCouplerY} 138,${simCouplerY}`} fill="#D97706" opacity="0.6" />
                  {/* Hitch Ball Platform */}
                  <rect x="166" y={simCouplerY - 2} width="12" height="4" rx="1" fill="#CBD5E1" />
                  {/* Chrome Hitch Ball (Dynamic size: 1-7/8", 2", 2-5/16") */}
                  <circle cx="172" cy={simCouplerY - ballR - 1} r={ballR} fill="url(#chromeBallGrad)" stroke="#64748B" strokeWidth="1" />
                </g>
              ) : hitchDropResult.mountType === "rise" ? (
                <g id="rise-shank">
                  {/* Inverted Rise Shank */}
                  <path
                    d={`M 124 ${simHitchY} L 150 ${simHitchY} L 150 ${simCouplerY} L 172 ${simCouplerY}`}
                    fill="none"
                    stroke="#8B5CF6"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <polygon points={`150,${simHitchY} 150,${simCouplerY} 138,${simHitchY}`} fill="#7C3AED" opacity="0.6" />
                  <rect x="166" y={simCouplerY - 2} width="12" height="4" rx="1" fill="#CBD5E1" />
                  <circle cx="172" cy={simCouplerY - ballR - 1} r={ballR} fill="url(#chromeBallGrad)" stroke="#64748B" strokeWidth="1" />
                </g>
              ) : (
                <g id="straight-shank">
                  {/* Level Straight Mount */}
                  <line x1="124" y1={simHitchY} x2="172" y2={simCouplerY} stroke="#10B981" strokeWidth="6" strokeLinecap="round" />
                  <circle cx="172" cy={simCouplerY - ballR - 1} r={ballR} fill="url(#chromeBallGrad)" stroke="#64748B" strokeWidth="1" />
                </g>
              )
            ) : (
              // Uncorrected: Straight line to unadjusted hitch (causes tilt)
              <g id="uncorrected-connection">
                <line x1="124" y1={simHitchY} x2="172" y2={simHitchY} stroke="#EF4444" strokeWidth="6" strokeLinecap="round" strokeDasharray="4 2" />
                <circle cx="172" cy={simHitchY - ballR - 1} r={ballR} fill="url(#chromeBallGrad)" stroke="#EF4444" strokeWidth="1" />
              </g>
            )}
          </g>

          {/* 4. Realistic Travel Trailer & Tongue (Pivots dynamically around trailer axle) */}
          <g
            id="trailer-assembly"
            transform={`rotate(${trailerRotationAngle}, ${axleX}, ${axleY})`}
            className="transition-transform duration-500 ease-out"
          >
            {/* Coupler Measurement Line & Label */}
            <text x="175" y={simCouplerLevelY - 14} fill="#10B981" fontSize="9" fontWeight="extrabold">
              Coupler {hitchDropResult.trailerCouplerHeight}&quot;
            </text>
            <line x1="172" y1={simCouplerLevelY} x2="172" y2={groundY} stroke="#10B981" strokeWidth="1" strokeDasharray="2 2" />

            {/* Trailer Coupler Socket Head */}
            <path
              d={`M 172 ${simCouplerY - 7} L 180 ${simCouplerY - 7} L 182 ${simCouplerY} L 195 ${simCouplerY} L 245 116`}
              fill="none"
              stroke="#E2E8F0"
              strokeWidth="5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Coupler Locking Latch */}
            <rect x="174" y={simCouplerY - 11} width="6" height="4" rx="1" fill="#F59E0B" />

            {/* A-Frame Tongue Lower Rail */}
            <line x1="182" y1={simCouplerY + 3} x2="245" y2="122" stroke="#475569" strokeWidth="4" />

            {/* Tongue Jack */}
            <line x1="202" y1={simCouplerY - 8} x2="202" y2={simCouplerY + 18} stroke="#94A3B8" strokeWidth="3.5" />
            <rect x="198" y={simCouplerY - 12} width="8" height="4" rx="1" fill="#334155" /> {/* Jack Head */}
            <line x1="196" y1={simCouplerY + 18} x2="208" y2={simCouplerY + 18} stroke="#64748B" strokeWidth="2.5" /> {/* Jack Foot */}

            {/* Dual Propane Tanks on Tongue */}
            <rect x="220" y="88" width="10" height="20" rx="3" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1" />
            <rect x="231" y="88" width="10" height="20" rx="3" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1" />
            <rect x="223" y="84" width="4" height="4" rx="1" fill="#64748B" />
            <rect x="234" y="84" width="4" height="4" rx="1" fill="#64748B" />

            {/* Trailer Main Body Shell */}
            {/* Upper Shell (Aerodynamic front curve, flat roof, rear slant) */}
            <path
              d="M 285 32 L 530 32 Q 545 32 545 48 L 545 88 L 245 88 L 245 68 Q 245 32 285 32 Z"
              fill="url(#trailerUpperGrad)"
              stroke="#78716C"
              strokeWidth="2"
            />

            {/* Mid Accent Stripe (Sunset Amber / Orange) */}
            <path
              d="M 245 88 L 545 88 L 545 102 L 245 102 Z"
              fill="url(#trailerStripeGrad)"
              stroke="#B45309"
              strokeWidth="1"
            />

            {/* Lower Rock Guard / Diamond Plate (with Single Axle Cutout at X=415) */}
            <path
              d={`M 245 102 L 545 102 L 545 120 L 439 120 A 24 24 0 0 0 391 120 L 245 120 Z`}
              fill="url(#trailerRockGuard)"
              stroke="#1E293B"
              strokeWidth="2"
            />

            {/* Rooftop AC Unit */}
            <rect x="365" y="24" width="42" height="8" rx="2" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1" />
            <line x1="375" y1="26" x2="395" y2="26" stroke="#94A3B8" strokeWidth="1" />

            {/* Camper Entry Door */}
            <rect x="290" y="48" width="30" height="68" rx="3" fill="#FEFCE8" stroke="#D97706" strokeWidth="1.5" />
            {/* Door Window */}
            <rect x="296" y="55" width="18" height="22" rx="2" fill="#0F172A" stroke="#CBD5E1" strokeWidth="1" />
            <circle cx="316" cy="85" r="2" fill="#334155" /> {/* Door Knob */}

            {/* Panoramic Tinted Side Window */}
            <rect x="345" y="48" width="62" height="28" rx="3" fill="#0F172A" stroke="#CBD5E1" strokeWidth="1.5" />
            <line x1="376" y1="48" x2="376" y2="76" stroke="#475569" strokeWidth="1" /> {/* Window Divider */}
            {/* Window Tint Reflection */}
            <polygon points="348,51 370,51 362,73 348,73" fill="#38BDF8" opacity="0.25" />

            {/* Rear Bunk Window */}
            <rect x="430" y="50" width="36" height="22" rx="2" fill="#0F172A" stroke="#CBD5E1" strokeWidth="1.5" />

            {/* Aerodynamic Wheel Well Fender (Single Axle Centered at X=415) */}
            <path
              d="M 389 120 A 26 26 0 0 1 441 120 Z"
              fill="#0F172A"
              stroke="#D97706"
              strokeWidth="2"
            />

            {/* Single Trailer Wheel (Modern Alloy, Centered at X=415, Y=118, Ground Contact at 135) */}
            <circle cx="415" cy={groundY - 17} r="17" fill="url(#tireGrad)" stroke="#0F172A" strokeWidth="2" />
            <circle cx="415" cy={groundY - 17} r="9" fill="#CBD5E1" stroke="#475569" strokeWidth="1.5" />
            <circle cx="415" cy={groundY - 17} r="4" fill="#0F172A" />
            {/* Lug Nuts */}
            <circle cx="412" cy={groundY - 20} r="1" fill="#FFFFFF" />
            <circle cx="418" cy={groundY - 20} r="1" fill="#FFFFFF" />
            <circle cx="412" cy={groundY - 14} r="1" fill="#FFFFFF" />
            <circle cx="418" cy={groundY - 14} r="1" fill="#FFFFFF" />

            {/* Exterior Clearance & Running Lights */}
            <circle cx="258" cy="42" r="2.5" fill="#F59E0B" stroke="#B45309" strokeWidth="0.5" /> {/* Amber front */}
            <circle cx="538" cy="42" r="2.5" fill="#EF4444" stroke="#991B1B" strokeWidth="0.5" /> {/* Red rear top */}
            <rect x="542" y="105" width="3" height="10" rx="1" fill="#EF4444" /> {/* Red rear bumper light */}

            {/* Rear Bumper & Spare Tire Mount */}
            <rect x="543" y="112" width="10" height="7" rx="1" fill="#334155" />
            <rect x="548" y="86" width="7" height="28" rx="2" fill="#0F172A" stroke="#334155" strokeWidth="1" /> {/* Spare Tire */}

            {/* Brand Decal on Trailer */}
            <text x="475" y="70" fill="#92400E" fontSize="9" fontWeight="900" fontStyle="italic" letterSpacing="1">
              AERO
            </text>
          </g>
        </svg>
      </div>

      {/* Footer labels */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center text-[11px] text-slate-400 pt-2 border-t border-slate-800 gap-1">
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-sky-400 inline-block" />
          <span>Vehicle Hitch: Ground to Inside Receiver Ceiling</span>
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" />
          <span>Trailer Coupler: Ground to Coupler Lip When Level</span>
        </span>
      </div>

      {/* 5. Weight Distribution Hitch (WDH) Simulator Section */}
      <div className="mt-4 pt-3 border-t border-slate-800">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 mb-3">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs uppercase font-extrabold tracking-wider text-slate-300">
              Weight Distribution (WDH) & Sway Control
            </span>
            {isWdhRecommended && (
              <Chip size="sm" variant="flat" color="warning" className="text-[10px] font-bold">
                ★ WDH Recommended (&gt;5k lbs / 500 lbs TW)
              </Chip>
            )}
            {wdhEnabled && (
              <Chip
                size="sm"
                variant="dot"
                color={
                  wdhTransfer.falrStatus === "optimal"
                    ? "success"
                    : wdhTransfer.falrStatus === "full"
                    ? "primary"
                    : wdhTransfer.falrStatus === "under_tensioned"
                    ? "warning"
                    : "danger"
                }
                className="text-[11px] font-bold"
              >
                {wdhTransfer.statusLabel}
              </Chip>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant={wdhEnabled ? "solid" : "bordered"}
              color={wdhEnabled ? "primary" : "default"}
              className="text-xs font-bold h-7 px-3"
              onPress={() => setWdhEnabled(!wdhEnabled)}
            >
              {wdhEnabled ? "✓ WDH Engaged" : "+ Engage WDH"}
            </Button>
          </div>
        </div>

        {wdhEnabled ? (
          <div className="space-y-3 bg-slate-900/50 p-3 sm:p-4 rounded-xl border border-slate-800/80">
            {/* Tension Slider */}
            <div>
              <div className="flex justify-between items-center mb-1.5 flex-wrap gap-1">
                <label className="text-xs font-semibold text-slate-200">
                  Front Axle Load Restoration (FALR):{" "}
                  <span className="text-primary-400 font-extrabold text-sm">{falrPercent}%</span>
                </label>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-slate-400">SAE J2807 Target: 50%–75%</span>
                  {falrPercent !== 50 && (
                    <Button
                      size="sm"
                      variant="light"
                      color="primary"
                      className="text-[10px] h-5 px-1.5 min-w-0"
                      onPress={() => setFalrPercent(50)}
                    >
                      Reset to 50%
                    </Button>
                  )}
                </div>
              </div>

              <Slider
                size="sm"
                step={5}
                minValue={0}
                maxValue={120}
                value={falrPercent}
                onChange={(v) => setFalrPercent(typeof v === "number" ? v : v[0])}
                color={
                  wdhTransfer.falrStatus === "optimal"
                    ? "success"
                    : wdhTransfer.falrStatus === "full"
                    ? "primary"
                    : wdhTransfer.falrStatus === "under_tensioned"
                    ? "warning"
                    : "danger"
                }
                className="max-w-full"
              />

              <div className="flex justify-between text-[10px] text-slate-400 mt-1 font-medium">
                <span>0% (Loose Bars)</span>
                <span className="text-emerald-400 font-bold">50% (Recommended)</span>
                <span>75%</span>
                <span>100% (Full Return)</span>
                <span className="text-rose-400">120% (Over-Tensioned)</span>
              </div>
            </div>

            {/* OEM / SAE Status Notice */}
            <div
              className={`p-2.5 rounded-lg border text-xs leading-relaxed ${
                wdhTransfer.falrStatus === "optimal"
                  ? "bg-emerald-950/40 border-emerald-800/40 text-emerald-200"
                  : wdhTransfer.falrStatus === "full"
                  ? "bg-sky-950/40 border-sky-800/40 text-sky-200"
                  : wdhTransfer.falrStatus === "under_tensioned"
                  ? "bg-amber-950/40 border-amber-800/40 text-amber-200"
                  : "bg-rose-950/40 border-rose-800/40 text-rose-200"
              }`}
            >
              💡 <strong>{wdhTransfer.statusLabel}:</strong> {wdhTransfer.statusAdvice}
            </div>

            {/* Live Dynamic Axle Load Shift Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="bg-slate-950/80 p-2.5 rounded-lg border border-slate-800 text-center">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">
                  1. Front Axle Restored
                </span>
                <div className="text-base sm:text-lg font-black text-emerald-400 mt-0.5">
                  +{wdhTransfer.frontRestoredLbs.toLocaleString()} lbs
                </div>
                <span className="text-[10px] text-slate-400 block mt-0.5">
                  Recovers steering authority
                </span>
              </div>

              <div className="bg-slate-950/80 p-2.5 rounded-lg border border-slate-800 text-center">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">
                  2. Rear Axle Relieved
                </span>
                <div className="text-base sm:text-lg font-black text-sky-400 mt-0.5">
                  -{wdhTransfer.rearRelievedLbs.toLocaleString()} lbs
                </div>
                <span className="text-[10px] text-slate-400 block mt-0.5">
                  Lifts sag by {wdhTransfer.squatRecoveryInches}&quot;
                </span>
              </div>

              <div className="bg-slate-950/80 p-2.5 rounded-lg border border-slate-800 text-center">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">
                  3. Trailer Axle Load
                </span>
                <div className="text-base sm:text-lg font-black text-amber-400 mt-0.5">
                  +{wdhTransfer.trailerTransferredLbs.toLocaleString()} lbs
                </div>
                <span className="text-[10px] text-slate-400 block mt-0.5">
                  Distributed back to trailer
                </span>
              </div>
            </div>

            {/* Expandable Advanced Vehicle Geometry */}
            <div className="pt-1">
              <button
                type="button"
                onClick={() => setShowAdvancedGeometry(!showAdvancedGeometry)}
                className="text-[11px] text-slate-400 hover:text-slate-200 flex items-center gap-1 font-semibold transition-colors"
              >
                <span>{showAdvancedGeometry ? "▼ Hide" : "▶ Show"} Advanced Geometry (Wheelbase & Overhang)</span>
              </button>

              {showAdvancedGeometry && (
                <div className="mt-2 p-3 bg-slate-950/70 rounded-lg border border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="text-slate-300 font-semibold block mb-1">
                      Vehicle Wheelbase (WB)
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min="70"
                        max="200"
                        step="1"
                        value={customWheelbase}
                        onChange={(e) => setCustomWheelbase(Math.max(60, parseInt(e.target.value, 10) || 120))}
                        className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1 text-white font-bold text-xs"
                      />
                      <span className="text-slate-400 text-xs">in</span>
                    </div>
                    <span className="text-[10px] text-slate-500 block mt-0.5">
                      Front axle center to rear axle center
                    </span>
                  </div>

                  <div>
                    <label className="text-slate-300 font-semibold block mb-1">
                      Rear Hitch Overhang
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min="20"
                        max="80"
                        step="1"
                        value={customOverhang}
                        onChange={(e) => setCustomOverhang(Math.max(20, parseInt(e.target.value, 10) || 45))}
                        className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1 text-white font-bold text-xs"
                      />
                      <span className="text-slate-400 text-xs">in</span>
                    </div>
                    <span className="text-[10px] text-slate-500 block mt-0.5">
                      Rear axle center to hitch ball
                    </span>
                  </div>

                  <div className="sm:col-span-2 flex justify-end">
                    <Button
                      size="sm"
                      variant="light"
                      color="default"
                      className="text-[10px] h-6 px-2 text-slate-400"
                      onPress={() => {
                        setCustomWheelbase(defaultGeometry.wheelbaseInches);
                        setCustomOverhang(defaultGeometry.rearOverhangInches);
                      }}
                    >
                      Reset to {vehicleTypeLabel} Presets ({defaultGeometry.wheelbaseInches}&quot; / {defaultGeometry.rearOverhangInches}&quot;)
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="p-3 bg-slate-900/30 rounded-xl border border-slate-800/60 text-xs text-slate-400 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
            <span>
              ℹ️ Standard weight-carrying hitch active. Spring bars and sway brackets are disengaged.
            </span>
            <Button
              size="sm"
              variant="flat"
              color="primary"
              className="text-[11px] font-semibold h-6 px-2.5"
              onPress={() => setWdhEnabled(true)}
            >
              Simulate WDH Spring Bars
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};
