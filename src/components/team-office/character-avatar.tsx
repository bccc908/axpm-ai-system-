"use client";

import type { MouseEvent } from "react";
import type { BoardMember, MemberStatus } from "@/lib/team-office/types";
import type { CharacterHandoffView } from "@/lib/team-office/handoffs";
import "@/components/team-office/character-motion.css";

/**
 * Original cinematic hero looks only.
 * Do not copy official costumes, logos, or names from any existing franchise.
 */
export type AvatarLook = {
  skin: string;
  hair: string;
  hairStyle: "short" | "long" | "bob" | "side" | "wavy" | "spiky";
  glasses?: boolean;
  primary: string;
  secondary: string;
  accent: string;
  metal: string;
  boot: string;
  cape?: { fill: string; lining: string };
  helmet?: "visor" | "hood" | "circlet";
  shoulders: "heavy" | "light" | "none";
  emblem:
    | "chevron"
    | "ring"
    | "compass"
    | "bracket"
    | "care"
    | "wave"
    | "diamond"
    | "flare"
    | "path"
    | "seal"
    | "pillar"
    | "stars"
    | "split";
};

/** Visual identity only. Not task data, poses, or status. */
export const AVATAR_LOOKS: Record<string, AvatarLook> = {
  ceo: {
    skin: "#e0b89a",
    hair: "#2a2118",
    hairStyle: "side",
    primary: "#141821",
    secondary: "#2a3144",
    accent: "#ff6a32",
    metal: "#c9a36a",
    boot: "#0c0e14",
    cape: { fill: "#0b0d12", lining: "#ff6a32" },
    shoulders: "heavy",
    emblem: "chevron",
  },
  hr: {
    skin: "#f0c9a8",
    hair: "#4a2c1a",
    hairStyle: "long",
    primary: "#c45c6e",
    secondary: "#f3d5c8",
    accent: "#e8b86d",
    metal: "#ecd9a8",
    boot: "#6b3040",
    cape: { fill: "#8a3a4c", lining: "#f3c9b0" },
    helmet: "circlet",
    shoulders: "light",
    emblem: "ring",
  },
  fleet: {
    skin: "#d9b08c",
    hair: "#1c1c1c",
    hairStyle: "short",
    glasses: true,
    primary: "#3a5166",
    secondary: "#1a2a38",
    accent: "#089fac",
    metal: "#8ea8b8",
    boot: "#1a2833",
    helmet: "visor",
    shoulders: "light",
    emblem: "compass",
  },
  builder: {
    skin: "#e8c4a0",
    hair: "#3b2a1c",
    hairStyle: "spiky",
    primary: "#ff6a32",
    secondary: "#1a1f2c",
    accent: "#ffd0a8",
    metal: "#c46a3a",
    boot: "#1a1f2c",
    shoulders: "heavy",
    emblem: "bracket",
  },
  support: {
    skin: "#f3d1b0",
    hair: "#6b3a22",
    hairStyle: "bob",
    primary: "#0a6e78",
    secondary: "#dcecee",
    accent: "#7ed0d8",
    metal: "#b8d4d8",
    boot: "#073f45",
    cape: { fill: "#0c4a52", lining: "#dcecee" },
    shoulders: "light",
    emblem: "care",
  },
  signals: {
    skin: "#e2b894",
    hair: "#241c14",
    hairStyle: "short",
    primary: "#8a4a12",
    secondary: "#1c1410",
    accent: "#f5a318",
    metal: "#d4923a",
    boot: "#1c1410",
    cape: { fill: "#5a3008", lining: "#f5a318" },
    shoulders: "light",
    emblem: "wave",
  },
  designer: {
    skin: "#f0c2b0",
    hair: "#2c1810",
    hairStyle: "long",
    primary: "#6b2d4a",
    secondary: "#e07a8a",
    accent: "#f0c878",
    metal: "#c98aa0",
    boot: "#3a1828",
    cape: { fill: "#4a1e36", lining: "#e07a8a" },
    shoulders: "light",
    emblem: "diamond",
  },
  marketing: {
    skin: "#ebc09a",
    hair: "#8a4a28",
    hairStyle: "wavy",
    primary: "#e07a3d",
    secondary: "#f3e1c8",
    accent: "#ffd27a",
    metal: "#e8b86d",
    boot: "#7a3c18",
    cape: { fill: "#c45c20", lining: "#f3e1c8" },
    shoulders: "light",
    emblem: "flare",
  },
  seo: {
    skin: "#e6c8a8",
    hair: "#3a2a22",
    hairStyle: "bob",
    primary: "#134e54",
    secondary: "#089fac",
    accent: "#9fe3d0",
    metal: "#5a8a88",
    boot: "#0b3034",
    helmet: "hood",
    shoulders: "none",
    emblem: "path",
  },
  audit: {
    skin: "#dcb896",
    hair: "#4a4440",
    hairStyle: "side",
    glasses: true,
    primary: "#4a5568",
    secondary: "#d7dde6",
    accent: "#cbd5e1",
    metal: "#9aa6b5",
    boot: "#2a303c",
    shoulders: "light",
    emblem: "seal",
  },
  presentation: {
    skin: "#e8c09c",
    hair: "#2b2218",
    hairStyle: "short",
    primary: "#6b2030",
    secondary: "#c9a36a",
    accent: "#e8c878",
    metal: "#d4b07a",
    boot: "#3a1218",
    cape: { fill: "#4a1520", lining: "#c9a36a" },
    shoulders: "light",
    emblem: "pillar",
  },
  research: {
    skin: "#e0b894",
    hair: "#1a1a1a",
    hairStyle: "side",
    glasses: true,
    primary: "#1c2040",
    secondary: "#3a4a8a",
    accent: "#8ab4ff",
    metal: "#6a7ab0",
    boot: "#101226",
    helmet: "hood",
    shoulders: "none",
    emblem: "stars",
  },
  bre: {
    skin: "#efc8a4",
    hair: "#5a3a20",
    hairStyle: "spiky",
    primary: "#3a2e28",
    secondary: "#b87333",
    accent: "#e8a05a",
    metal: "#8a5a32",
    boot: "#1c1612",
    shoulders: "heavy",
    emblem: "split",
  },
};

function motionDelay(id: string): string {
  let n = 0;
  for (const ch of id) n += ch.charCodeAt(0);
  return `${(n % 19) / 10}s`;
}

function figureClass(status: MemberStatus): string {
  if (status === "working") return "to-figure-working";
  if (status === "waiting") return "to-figure-waiting";
  if (status === "blocked") return "to-figure-blocked";
  return "to-figure-idle";
}

const DEFAULT_LOOK: AvatarLook = {
  skin: "#e4c09a",
  hair: "#2a2118",
  hairStyle: "short",
  primary: "#3d4a63",
  secondary: "#2a3144",
  accent: "#089fac",
  metal: "#8ea0b5",
  boot: "#1a1f2c",
  shoulders: "light",
  emblem: "chevron",
};

export function statusColor(status: MemberStatus, selected: boolean): string {
  if (selected) return "#ff6a32";
  if (status === "blocked") return "#f87171";
  if (status === "waiting") return "#fbbf24";
  if (status === "working") return "#089fac";
  return "#8b93a7";
}

function Hair({ style, color }: { style: AvatarLook["hairStyle"]; color: string }) {
  const shine = "rgba(255,255,255,0.18)";
  if (style === "long") {
    return (
      <>
        <path d="M -16 4 C -20 16, -18 30, -12 36 L -9 10 L 9 10 L 12 36 C 18 30, 20 16, 16 4 C 12 -16, -12 -16, -16 4 Z" fill={color} />
        <path d="M -15 -2 C -16 -16, 16 -16, 15 -2 C 8 -12, -8 -12, -15 -2 Z" fill={color} />
        <path d="M -8 -10 C -2 -16, 8 -14, 6 -8" fill="none" stroke={shine} strokeWidth={1.2} strokeLinecap="round" />
      </>
    );
  }
  if (style === "bob") {
    return (
      <>
        <path d="M -16 -2 C -18 12, -12 20, -8 20 L 8 20 C 12 20, 18 12, 16 -2 C 12 -16, -12 -16, -16 -2 Z" fill={color} />
        <path d="M -7 -9 C 0 -15, 8 -12, 6 -7" fill="none" stroke={shine} strokeWidth={1.1} strokeLinecap="round" />
      </>
    );
  }
  if (style === "spiky") {
    return (
      <>
        <path d="M -14 0 L -13 -18 L -6 -6 L -2 -20 L 4 -6 L 9 -18 L 14 0 C 12 -12, -12 -12, -14 0 Z" fill={color} />
        <path d="M -2 -12 L 1 -8" fill="none" stroke={shine} strokeWidth={1} strokeLinecap="round" />
      </>
    );
  }
  if (style === "wavy") {
    return (
      <>
        <path d="M -16 0 C -20 14, -10 22, -7 20 C -4 8, 0 8, 0 8 C 0 8, 4 8, 7 20 C 10 22, 20 14, 16 0 C 12 -16, -12 -16, -16 0 Z" fill={color} />
        <path d="M -8 -8 C -2 -14, 7 -12, 5 -6" fill="none" stroke={shine} strokeWidth={1.1} strokeLinecap="round" />
      </>
    );
  }
  if (style === "side") {
    return (
      <>
        <path d="M -15 -1 C -16 -16, 6 -20, 15 -8 L 13 2 C 4 -10, -8 -10, -15 -1 Z" fill={color} />
        <path d="M 8 -8 C 18 -2, 16 10, 11 12 L 8 0 Z" fill={color} />
        <path d="M -6 -10 C 0 -15, 6 -12, 7 -8" fill="none" stroke={shine} strokeWidth={1.1} strokeLinecap="round" />
      </>
    );
  }
  return (
    <>
      <path d="M -14 0 C -16 -15, 16 -15, 14 0 C 8 -9, -8 -9, -14 0 Z" fill={color} />
      <path d="M -6 -9 C 0 -14, 7 -11, 5 -7" fill="none" stroke={shine} strokeWidth={1.1} strokeLinecap="round" />
    </>
  );
}

function Face({ look }: { look: AvatarLook }) {
  return (
    <g>
      {look.helmet === "hood" ? (
        <path
          d="M -18 10 C -24 -6, -14 -26, 0 -27 C 14 -26, 24 -6, 18 10 L 13 8 C 16 -4, 10 -18, 0 -19 C -10 -18, -16 -4, -13 8 Z"
          fill={look.primary}
          stroke={look.metal}
          strokeWidth={0.8}
        />
      ) : null}
      <ellipse cx={0} cy={2} rx={13} ry={14.5} fill={look.skin} />
      <ellipse cx={-5} cy={5} rx={4} ry={3} fill="rgba(180,80,70,0.12)" />
      <ellipse cx={5} cy={5} rx={4} ry={3} fill="rgba(180,80,70,0.12)" />
      <Hair style={look.hairStyle} color={look.hair} />
      <path d="M -7 -2 Q -4.5 -4.2 -2.5 -2" fill="none" stroke={look.hair} strokeWidth={1.15} strokeLinecap="round" />
      <path d="M 2.5 -2 Q 4.5 -4.2 7 -2" fill="none" stroke={look.hair} strokeWidth={1.15} strokeLinecap="round" />
      <ellipse cx={-4.5} cy={2} rx={1.55} ry={2} fill="#1a1a1a" />
      <ellipse cx={4.5} cy={2} rx={1.55} ry={2} fill="#1a1a1a" />
      <circle cx={-3.9} cy={1.3} r={0.55} fill="#fff" />
      <circle cx={5.1} cy={1.3} r={0.55} fill="#fff" />
      <path d="M -2.6 8.2 Q 0 11 2.6 8.2" fill="none" stroke="#8a5a44" strokeWidth={1.15} strokeLinecap="round" />
      {look.glasses && look.helmet !== "visor" ? (
        <g fill="none" stroke={look.metal} strokeWidth={1.2}>
          <rect x={-8.6} y={-1.1} width={7.2} height={6.2} rx={1.6} />
          <rect x={1.4} y={-1.1} width={7.2} height={6.2} rx={1.6} />
          <path d="M -1.4 2 H 1.4" />
        </g>
      ) : null}
      {look.helmet === "visor" ? (
        <g>
          <path d="M -13 0 L 13 0 L 12 6.5 L -12 6.5 Z" fill={look.accent} opacity={0.42} />
          <path d="M -13 0 L 13 0 L 12.2 1.6 L -12.2 1.6 Z" fill={look.metal} />
          <path d="M -12 6.5 L 12 6.5" fill="none" stroke={look.metal} strokeWidth={0.8} />
        </g>
      ) : null}
      {look.helmet === "circlet" ? (
        <path d="M -12 -8 Q 0 -14.5 12 -8" fill="none" stroke={look.metal} strokeWidth={2} strokeLinecap="round" />
      ) : null}
      {look.helmet === "hood" ? (
        <path
          d="M -13 8 C -16 -2, -10 -16, 0 -17 C 10 -16, 16 -2, 13 8"
          fill="none"
          stroke={look.metal}
          strokeWidth={1.1}
          opacity={0.7}
        />
      ) : null}
    </g>
  );
}

function Emblem({ kind, color, metal }: { kind: AvatarLook["emblem"]; color: string; metal: string }) {
  switch (kind) {
    case "chevron":
      return (
        <g fill="none" stroke={color} strokeWidth={1.8} strokeLinejoin="round" strokeLinecap="round">
          <path d="M -5.5 5.5 L 0 0.5 L 5.5 5.5" />
          <path d="M -3.5 8 H 3.5" />
        </g>
      );
    case "ring":
      return <circle cx={0} cy={3} r={4.2} fill="none" stroke={color} strokeWidth={1.8} />;
    case "compass":
      return (
        <g>
          <circle cx={0} cy={3} r={4.6} fill="none" stroke={metal} strokeWidth={1} />
          <path d="M 0 -1.2 L 1.1 3 L 0 7.2 L -1.1 3 Z" fill={color} />
          <path d="M -4.2 3 L 4.2 3" stroke={metal} strokeWidth={0.7} />
        </g>
      );
    case "bracket":
      return (
        <g fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round">
          <path d="M -4 0 L -6 0 L -6 8 L -4 8" />
          <path d="M 4 0 L 6 0 L 6 8 L 4 8" />
        </g>
      );
    case "care":
      return (
        <g>
          <rect x={-5} y={-1} width={10} height={10} rx={2.2} fill="none" stroke={metal} strokeWidth={1} />
          <path d="M 0 1.2 V 6.8 M -2.8 4 H 2.8" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
        </g>
      );
    case "wave":
      return (
        <g fill="none" stroke={color} strokeWidth={1.35} strokeLinecap="round">
          <path d="M -2 7 A 5 5 0 0 1 -2 -1" />
          <path d="M 0.5 8.2 A 7.2 7.2 0 0 1 0.5 -2.2" />
          <path d="M 3 9 A 9 9 0 0 1 3 -3" />
        </g>
      );
    case "diamond":
      return <path d="M 0 -2 L 4.4 3.5 L 0 9 L -4.4 3.5 Z" fill={color} stroke={metal} strokeWidth={0.7} />;
    case "flare":
      return (
        <g fill={color}>
          <path d="M 0 -2 L 1.2 3.2 L 0 4 L -1.2 3.2 Z" />
          <path d="M 0 3 L 5.5 0.2 L 1.4 4.4 Z" />
          <path d="M 0 3 L 4.2 7.8 L 0.4 5 Z" />
        </g>
      );
    case "path":
      return (
        <g fill="none" stroke={color} strokeWidth={1.6} strokeLinecap="round">
          <path d="M -5.5 6.5 Q -1 1, 2 4 Q 4 6, 6 2" />
          <circle cx={-5.5} cy={6.5} r={1.15} fill={color} stroke="none" />
          <circle cx={6} cy={2} r={1.15} fill={color} stroke="none" />
        </g>
      );
    case "seal":
      return (
        <g>
          <polygon points="0,-2 2.3,-1.1 2.6,1.4 0.8,3.3 -0.8,3.3 -2.6,1.4 -2.3,-1.1" fill="none" stroke={color} strokeWidth={1.3} transform="translate(0 3) scale(1.35)" />
        </g>
      );
    case "pillar":
      return (
        <g fill={color}>
          <rect x={-3.2} y={0.4} width={6.4} height={1.4} rx={0.3} />
          <rect x={-1.7} y={1.8} width={3.4} height={6} />
          <rect x={-3.2} y={7.6} width={6.4} height={1.4} rx={0.3} />
        </g>
      );
    case "stars":
      return (
        <g fill={color}>
          <circle cx={-3.4} cy={1.4} r={1.05} />
          <circle cx={3.0} cy={0.6} r={0.85} />
          <circle cx={0.2} cy={5.8} r={1.15} />
          <circle cx={2.2} cy={3.4} r={0.6} />
        </g>
      );
    case "split":
      return (
        <g fill="none" stroke={color} strokeWidth={1.7} strokeLinejoin="round">
          <path d="M -5 7 L -1 1 L -5 -2" />
          <path d="M 5 -2 L 1 4 L 5 7" />
        </g>
      );
    default:
      return null;
  }
}

function Cape({ look }: { look: AvatarLook }) {
  if (!look.cape) return null;
  const { fill, lining } = look.cape;
  return (
    <g className="to-cape-idle">
      <path d="M -12 -4 C -30 4, -36 26, -26 42 C -10 30, 0 22, 0 18 C 0 22, 10 30, 26 42 C 36 26, 30 4, 12 -4 Z" fill={fill} />
      <path d="M -12 -1 C -24 10, -22 28, -16 34 L -8 22 L 0 12 L 8 22 L 16 34 C 22 28, 24 10, 12 -1 Z" fill={lining} opacity={0.85} />
    </g>
  );
}

function Shoulders({ look }: { look: AvatarLook }) {
  if (look.shoulders === "none") return null;
  if (look.shoulders === "heavy") {
    return (
      <g>
        <path d="M -14 0 L -23 -5 L -26 2 L -23 10 L -14 9 Z" fill={look.metal} stroke={look.secondary} strokeWidth={0.7} />
        <path d="M 14 0 L 23 -5 L 26 2 L 23 10 L 14 9 Z" fill={look.metal} stroke={look.secondary} strokeWidth={0.7} />
        <path d="M -21 -3 L -16 2" stroke={look.accent} strokeWidth={1} opacity={0.8} />
        <path d="M 21 -3 L 16 2" stroke={look.accent} strokeWidth={1} opacity={0.8} />
      </g>
    );
  }
  return (
    <g>
      <ellipse cx={-16} cy={4} rx={8} ry={6} fill={look.metal} />
      <ellipse cx={16} cy={4} rx={8} ry={6} fill={look.metal} />
      <ellipse cx={-16} cy={3} rx={5} ry={3.2} fill={look.accent} opacity={0.35} />
      <ellipse cx={16} cy={3} rx={5} ry={3.2} fill={look.accent} opacity={0.35} />
    </g>
  );
}

function ArmorTorso({ look }: { look: AvatarLook }) {
  return (
    <g>
      <rect x={-15} y={-6} width={30} height={30} rx={8} fill={look.primary} />
      <path d="M -11 -3 L 0 5 L 11 -3 L 11 16 L 0 22 L -11 16 Z" fill={look.secondary} opacity={0.55} />
      <path d="M -9 -2 L 0 4 L 9 -2" fill="none" stroke={look.metal} strokeWidth={0.8} opacity={0.8} />
      <rect x={-16} y={18} width={32} height={5.5} rx={1.2} fill={look.metal} />
      <rect x={-3} y={18.6} width={6} height={4.2} rx={0.8} fill={look.accent} />
      <rect x={-7.5} y={-9} width={15} height={6} rx={2.2} fill={look.metal} />
      <rect x={-6} y={-8} width={12} height={3.2} rx={1.2} fill={look.primary} />
      <g transform="translate(0 2)">
        <Emblem kind={look.emblem} color={look.accent} metal={look.metal} />
      </g>
    </g>
  );
}

function Arm({
  d,
  look,
  className,
  delay,
}: {
  d: string;
  look: AvatarLook;
  className?: string;
  delay?: string;
}) {
  const inner = (
    <path d={d} fill="none" stroke={look.primary} strokeWidth={6} strokeLinecap="round" />
  );
  if (!className) return inner;
  return (
    <g className={className} style={delay ? { animationDelay: delay } : undefined}>
      {inner}
    </g>
  );
}

function HandoffLimbs({
  look,
  handoff,
  delay,
}: {
  look: AvatarLook;
  handoff: CharacterHandoffView;
  delay: string;
}) {
  const { phase, stride, reach, role } = handoff;
  if (phase === "sit") {
    if (role === "giver") {
      return (
        <g>
          <Arm className="to-arm-type-left" delay={delay} look={look} d="M -12 6 C -18 12, -10 18, -4 16" />
          <Arm className="to-arm-type-right" delay={delay} look={look} d="M 12 6 C 22 10, 26 14, 22 18" />
        </g>
      );
    }
    return (
      <>
        <path d="M -12 6 C -20 14, -16 20, -8 18" fill="none" stroke={look.primary} strokeWidth={6} strokeLinecap="round" />
        <path d="M 12 6 C 20 14, 16 20, 8 18" fill="none" stroke={look.primary} strokeWidth={6} strokeLinecap="round" />
      </>
    );
  }
  if (phase === "reach") {
    const offer = 16 + reach * 22;
    const take = 16 + reach * 22;
    if (role === "giver") {
      return (
        <>
          <path d="M -12 6 C -16 16, -14 24, -10 28" fill="none" stroke={look.primary} strokeWidth={6} strokeLinecap="round" />
          <g transform={`rotate(${8 + reach * 18} 12 6)`}>
            <path d={`M 12 6 C 18 14, 20 ${12 + offer * 0.55}, 16 ${6 + offer}`} fill="none" stroke={look.primary} strokeWidth={6} strokeLinecap="round" />
          </g>
          <path d="M -5 20 L -7 34" fill="none" stroke={look.boot} strokeWidth={5} strokeLinecap="round" />
          <path d="M 5 20 L 7 34" fill="none" stroke={look.boot} strokeWidth={5} strokeLinecap="round" />
        </>
      );
    }
    return (
      <>
        <g transform={`rotate(${-8 - reach * 18} -12 6)`}>
          <path d={`M -12 6 C -18 14, -20 ${12 + take * 0.55}, -16 ${6 + take}`} fill="none" stroke={look.primary} strokeWidth={6} strokeLinecap="round" />
        </g>
        <path d="M 12 6 C 16 16, 14 24, 10 28" fill="none" stroke={look.primary} strokeWidth={6} strokeLinecap="round" />
        <path d="M -5 20 L -7 34" fill="none" stroke={look.boot} strokeWidth={5} strokeLinecap="round" />
        <path d="M 5 20 L 7 34" fill="none" stroke={look.boot} strokeWidth={5} strokeLinecap="round" />
      </>
    );
  }
  const left = stride * 26;
  const right = -stride * 24;
  return (
    <>
      <g transform={`rotate(${left} -12 6)`}>
        <path d="M -12 6 C -16 16, -14 26, -10 32" fill="none" stroke={look.primary} strokeWidth={6} strokeLinecap="round" />
      </g>
      <g transform={`rotate(${right} 12 6)`}>
        <path d="M 12 6 C 16 16, 14 26, 10 32" fill="none" stroke={look.primary} strokeWidth={6} strokeLinecap="round" />
      </g>
      <g transform={`rotate(${-stride * 16} -5 20)`}>
        <path d="M -5 20 L -8 36" fill="none" stroke={look.boot} strokeWidth={5} strokeLinecap="round" />
      </g>
      <g transform={`rotate(${stride * 16} 5 20)`}>
        <path d="M 5 20 L 8 36" fill="none" stroke={look.boot} strokeWidth={5} strokeLinecap="round" />
      </g>
    </>
  );
}

export function CharacterAvatar(props: {
  member: BoardMember;
  selected: boolean;
  label: string;
  statusLabel: string;
  showBadge: boolean;
  dimmed?: boolean;
  handoff?: CharacterHandoffView;
  onSelect: (id: string) => void;
}) {
  const { member, selected, label, statusLabel, showBadge, dimmed, handoff, onSelect } = props;
  const look = AVATAR_LOOKS[member.id] ?? DEFAULT_LOOK;
  const accent = statusColor(member.status, selected);
  const working = member.status === "working";
  const blocked = member.status === "blocked";
  const waiting = member.status === "waiting";
  const lean = working ? 4 : waiting ? -3 : 0;
  const armUp = blocked;
  const delay = motionDelay(member.id);

  const onClick = (event: MouseEvent<SVGGElement>) => {
    event.stopPropagation();
    onSelect(member.id);
  };

  return (
    <g
      transform={`translate(${member.x} ${member.y}) scale(1.42)`}
      onClick={onClick}
      style={{ cursor: "pointer", opacity: dimmed ? 0.28 : 1 }}
      role="button"
      tabIndex={0}
      data-member-id={member.id}
      data-motion={member.status}
      aria-label={`${member.name}, ${statusLabel}`}
    >
      {/* Furniture stays put. The figure is the part that moves. */}
      <ellipse cx={0} cy={36} rx={40} ry={9} fill="rgba(0,0,0,0.32)" />
      <rect x={-18} y={-8} width={36} height={28} rx={4} fill="#252b38" stroke="#3a4254" strokeWidth={1} />
      <rect x={-20} y={-20} width={8} height={28} rx={2} fill="#2c3344" />
      <rect x={12} y={-20} width={8} height={28} rx={2} fill="#2c3344" />
      <g>
        <rect x={-42} y={18} width={84} height={16} rx={2} fill="#3a3228" stroke="#524737" strokeWidth={1} />
        <rect x={-40} y={16} width={80} height={5} rx={1} fill="#5a4c3c" />
        <rect x={-38} y={32} width={6} height={12} fill="#2c261e" />
        <rect x={32} y={32} width={6} height={12} fill="#2c261e" />
        <rect x={-16} y={-6} width={32} height={22} rx={2} fill="#0e121a" stroke="#2a3142" strokeWidth={1.2} />
        <rect
          className={working ? "to-monitor-glow" : undefined}
          x={-13}
          y={-3}
          width={26}
          height={16}
          rx={1}
          fill={working ? "rgba(8,159,172,0.45)" : waiting ? "rgba(251,191,36,0.25)" : "#151b26"}
        />
        {working ? (
          <rect className="to-monitor-scan" x={-13} y={-3} width={26} height={3} fill="rgba(255,106,50,0.4)" />
        ) : null}
        <rect x={-3} y={16} width={6} height={4} fill="#2a3142" />
      </g>

      {/* Travel lives on its own SVG group: never share that node with class or style,
          or a CSS transform can replace the walk (same class of bug as the v1 head-detach). */}
      <g
        transform={`translate(${handoff?.x ?? 0} ${handoff?.y ?? 0})`}
        data-handoff-role={handoff?.role}
        data-handoff-phase={handoff?.phase}
        data-handoff-x={handoff ? handoff.x.toFixed(1) : undefined}
        data-handoff-y={handoff ? handoff.y.toFixed(1) : undefined}
      >
      <g
        className={handoff ? undefined : figureClass(member.status)}
        style={handoff ? undefined : { animationDelay: delay }}
      >
        {working || (handoff && handoff.phase !== "sit") ? (
          <ellipse
            className={handoff ? undefined : "to-work-shadow"}
            cx={0}
            cy={40}
            rx={16}
            ry={5}
            fill="rgba(8,159,172,0.35)"
            opacity={handoff && handoff.phase === "sit" ? 0 : 0.9}
            style={handoff ? undefined : { animationDelay: delay }}
          />
        ) : null}
        <g transform={`translate(${lean} -6)`}>
          <ellipse cx={0} cy={10} rx={22} ry={16} fill={look.accent} opacity={0.12} />
          <Cape look={look} />
          <ArmorTorso look={look} />
          <Shoulders look={look} />
          {armUp ? (
            <>
              <g className="to-arm">
                <path d="M -12 2 C -22 -10, -24 -22, -18 -28" fill="none" stroke={look.primary} strokeWidth={6} strokeLinecap="round" />
              </g>
              <g className="to-arm">
                <path d="M 12 2 C 22 -10, 24 -22, 18 -28" fill="none" stroke={look.primary} strokeWidth={6} strokeLinecap="round" />
              </g>
            </>
          ) : handoff ? (
            <HandoffLimbs look={look} handoff={handoff} delay={delay} />
          ) : working ? (
            <>
              <g className="to-arms-type" style={{ animationDelay: delay }}>
                <Arm className="to-arm-type-left" delay={delay} look={look} d="M -12 6 C -18 12, -10 18, -4 16" />
                <Arm className="to-arm-type-right" delay={delay} look={look} d="M 12 6 C 22 10, 26 14, 22 18" />
              </g>
              <g className="to-arms-walk" style={{ animationDelay: delay }}>
                <Arm className="to-arm-swing-left" delay={delay} look={look} d="M -12 6 C -16 16, -14 26, -10 32" />
                <Arm className="to-arm-swing-right" delay={delay} look={look} d="M 12 6 C 16 16, 14 26, 10 32" />
              </g>
              <g className="to-leg-left" style={{ animationDelay: delay }}>
                <path d="M -5 20 L -8 36" fill="none" stroke={look.boot} strokeWidth={5} strokeLinecap="round" />
              </g>
              <g className="to-leg-right" style={{ animationDelay: delay }}>
                <path d="M 5 20 L 8 36" fill="none" stroke={look.boot} strokeWidth={5} strokeLinecap="round" />
              </g>
            </>
          ) : (
            <>
              <path d="M -12 6 C -20 14, -16 20, -8 18" fill="none" stroke={look.primary} strokeWidth={6} strokeLinecap="round" />
              <path d="M 12 6 C 20 14, 16 20, 8 18" fill="none" stroke={look.primary} strokeWidth={6} strokeLinecap="round" />
            </>
          )}
          {/* SVG translate stays on the outer group. CSS rotate must not share that node,
              or it replaces the offset and the head flies off the body. */}
          <g transform="translate(0 -28)">
            <g
              className={
                handoff && handoff.phase !== "sit"
                  ? undefined
                  : member.status === "idle" || member.status === "unknown"
                    ? "to-head-idle"
                    : working
                      ? "to-head-work"
                      : undefined
              }
              style={
                handoff && handoff.phase !== "sit"
                  ? undefined
                  : member.status === "idle" || member.status === "unknown" || working
                    ? { animationDelay: delay }
                    : undefined
              }
              transform={
                handoff && handoff.phase === "reach"
                  ? `rotate(${handoff.role === "giver" ? 6 : -6})`
                  : undefined
              }
            >
              <Face look={look} />
            </g>
          </g>
        </g>
        {showBadge ? (
          <g transform="translate(28 -44)">
            <rect x={0} y={0} width={Math.max(70, statusLabel.length * 9 + 22)} height={20} rx={10} fill="#111521" stroke={accent} strokeWidth={1.3} />
            <circle className="to-badge-dot" cx={10} cy={10} r={3.4} fill={accent} />
            <text x={18} y={14.5} fill="#e8eaef" style={{ fontSize: 11, fontFamily: "inherit", fontWeight: 600 }}>
              {statusLabel}
            </text>
          </g>
        ) : null}
      </g>
      </g>

      {selected ? (
        <ellipse cx={0} cy={36} rx={48} ry={14} fill="none" stroke="#ff6a32" strokeWidth={2.4} />
      ) : null}

      <text
        x={0}
        y={58}
        textAnchor="middle"
        fill={selected ? "#ff6a32" : "#e8eaef"}
        style={{ fontSize: 13, fontFamily: "inherit", fontWeight: 700 }}
      >
        {label}
      </text>
    </g>
  );
}

export function MiniAvatar({ member, size = 36 }: { member: BoardMember; size?: number }) {
  const look = AVATAR_LOOKS[member.id] ?? DEFAULT_LOOK;
  const accent = statusColor(member.status, false);
  return (
    <svg width={size} height={size} viewBox="-22 -28 44 52" aria-hidden className="shrink-0">
      <circle cx={0} cy={2} r={20} fill="#161b27" stroke={accent} strokeWidth={1.4} />
      {look.cape ? (
        <path d="M -10 8 C -18 16, -16 24, -8 24 H 8 C 16 24, 18 16, 10 8 Z" fill={look.cape.fill} />
      ) : null}
      <rect x={-12} y={8} width={24} height={16} rx={6} fill={look.primary} />
      <path d="M -3 12 L 0 9 L 3 12 L 0 16 Z" fill={look.accent} />
      <g transform="translate(0 -4)">
        <Face look={look} />
      </g>
    </svg>
  );
}
