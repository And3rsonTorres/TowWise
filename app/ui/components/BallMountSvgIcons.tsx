"use client";

import React from "react";
import { MountHardwareId } from "@/app/lib/utils/HitchDropCalculator";

interface SvgProps {
  className?: string;
}

export const FixedDropMountSvg: React.FC<SvgProps> = ({ className = "w-full h-16" }) => (
  <svg viewBox="0 0 120 70" className={`${className} overflow-visible`} xmlns="http://www.w3.org/2000/svg">
    {/* Receiver Tube (ghosted reference) */}
    <rect x="5" y="10" width="30" height="20" rx="2" fill="#1e293b" stroke="#475569" strokeWidth="1.5" strokeDasharray="3 2" />
    <text x="7" y="24" fill="#64748b" fontSize="7" fontWeight="bold">2&quot; REC</text>
    {/* Mount Shank - Dropping downward */}
    <path
      d="M 18 15 L 56 15 L 56 45 L 86 45 L 86 53 L 46 53 L 46 23 L 18 23 Z"
      fill="#334155"
      stroke="#94a3b8"
      strokeWidth="1.5"
    />
    {/* Hitch Pin Hole */}
    <circle cx="28" cy="19" r="3.5" fill="#0f172a" stroke="#64748b" strokeWidth="1" />
    {/* Gusset Reinforcement */}
    <polygon points="46,35 56,23 56,35" fill="#475569" />
    {/* Chrome Ball */}
    <circle cx="76" cy="35" r="8" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="1.5" />
    <rect x="72" y="43" width="8" height="3" fill="#cbd5e1" />
    <rect x="74" y="53" width="4" height="6" fill="#94a3b8" />
    <rect x="70" y="56" width="12" height="4" rx="1" fill="#cbd5e1" />
  </svg>
);

export const InvertedRiseMountSvg: React.FC<SvgProps> = ({ className = "w-full h-16" }) => (
  <svg viewBox="0 0 120 70" className={`${className} overflow-visible`} xmlns="http://www.w3.org/2000/svg">
    {/* Receiver Tube (ghosted reference) */}
    <rect x="5" y="38" width="30" height="20" rx="2" fill="#1e293b" stroke="#475569" strokeWidth="1.5" strokeDasharray="3 2" />
    <text x="7" y="52" fill="#64748b" fontSize="7" fontWeight="bold">2&quot; REC</text>
    {/* Inverted Rise Shank - Rising upward */}
    <path
      d="M 18 43 L 46 43 L 46 15 L 86 15 L 86 23 L 56 23 L 56 51 L 18 51 Z"
      fill="#334155"
      stroke="#8b5cf6"
      strokeWidth="1.5"
    />
    {/* Hitch Pin Hole */}
    <circle cx="28" cy="47" r="3.5" fill="#0f172a" stroke="#64748b" strokeWidth="1" />
    {/* Gusset Reinforcement */}
    <polygon points="46,28 56,40 46,40" fill="#475569" />
    {/* Chrome Ball on Elevated Platform */}
    <circle cx="76" cy="7" r="8" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="1.5" />
    <rect x="72" y="14" width="8" height="2" fill="#cbd5e1" />
    <rect x="74" y="23" width="4" height="6" fill="#94a3b8" />
    <rect x="70" y="26" width="12" height="4" rx="1" fill="#cbd5e1" />
  </svg>
);

export const TriBallMountSvg: React.FC<SvgProps> = ({ className = "w-full h-16" }) => (
  <svg viewBox="0 0 120 70" className={`${className} overflow-visible`} xmlns="http://www.w3.org/2000/svg">
    {/* Receiver Tube */}
    <rect x="5" y="24" width="30" height="20" rx="2" fill="#1e293b" stroke="#475569" strokeWidth="1.5" strokeDasharray="3 2" />
    <text x="7" y="38" fill="#64748b" fontSize="7" fontWeight="bold">2&quot; REC</text>
    {/* Solid Heavy Shank */}
    <rect x="18" y="29" width="54" height="12" rx="2" fill="#334155" stroke="#38bdf8" strokeWidth="1.5" />
    {/* Hitch Pin Hole */}
    <circle cx="28" cy="35" r="3.5" fill="#0f172a" stroke="#64748b" strokeWidth="1" />
    {/* Center Forged Hub */}
    <circle cx="74" cy="35" r="10" fill="#1e293b" stroke="#38bdf8" strokeWidth="1.5" />
    {/* Ball 1: Right 2-5/16" */}
    <circle cx="91" cy="35" r="9" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="1.5" />
    {/* Ball 2: Top 2" */}
    <circle cx="74" cy="18" r="8" fill="#cbd5e1" stroke="#94a3b8" strokeWidth="1.5" />
    {/* Ball 3: Bottom 1-7/8" */}
    <circle cx="74" cy="52" r="7" fill="#94a3b8" stroke="#64748b" strokeWidth="1.5" />
  </svg>
);

export const AdjustableMountSvg: React.FC<SvgProps> = ({ className = "w-full h-16" }) => (
  <svg viewBox="0 0 120 70" className={`${className} overflow-visible`} xmlns="http://www.w3.org/2000/svg">
    {/* Receiver Tube */}
    <rect x="5" y="20" width="28" height="20" rx="2" fill="#1e293b" stroke="#475569" strokeWidth="1.5" strokeDasharray="3 2" />
    <text x="7" y="34" fill="#64748b" fontSize="7" fontWeight="bold">2&quot; REC</text>
    {/* Shank Bar to Channel */}
    <rect x="18" y="25" width="36" height="12" rx="1" fill="#334155" stroke="#f59e0b" strokeWidth="1.5" />
    <circle cx="28" cy="31" r="3.5" fill="#0f172a" stroke="#64748b" strokeWidth="1" />
    {/* Vertical Channel Track */}
    <rect x="52" y="8" width="13" height="52" rx="2" fill="#1e293b" stroke="#f59e0b" strokeWidth="1.5" />
    {/* Channel Pin Holes */}
    <circle cx="58.5" cy="14" r="1.8" fill="#0f172a" stroke="#475569" />
    <circle cx="58.5" cy="22" r="1.8" fill="#0f172a" stroke="#475569" />
    <circle cx="58.5" cy="30" r="1.8" fill="#f59e0b" stroke="#d97706" />
    <circle cx="58.5" cy="38" r="1.8" fill="#f59e0b" stroke="#d97706" />
    <circle cx="58.5" cy="46" r="1.8" fill="#0f172a" stroke="#475569" />
    <circle cx="58.5" cy="54" r="1.8" fill="#0f172a" stroke="#475569" />
    {/* Slider Bracket */}
    <rect x="62" y="25" width="15" height="20" rx="2" fill="#475569" stroke="#94a3b8" strokeWidth="1.5" />
    {/* Dual Ball (Up/Down) */}
    <circle cx="84" cy="29" r="7.5" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="1.5" />
    <circle cx="84" cy="42" r="6" fill="#cbd5e1" stroke="#94a3b8" strokeWidth="1.5" />
  </svg>
);

export const MountHardwareSvg: React.FC<{ id: MountHardwareId; className?: string }> = ({
  id,
  className,
}) => {
  switch (id) {
    case "inverted_rise":
      return <InvertedRiseMountSvg className={className} />;
    case "tri_ball":
      return <TriBallMountSvg className={className} />;
    case "adjustable":
      return <AdjustableMountSvg className={className} />;
    case "fixed_drop":
    default:
      return <FixedDropMountSvg className={className} />;
  }
};
