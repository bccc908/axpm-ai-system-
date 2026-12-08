"use client";

import { useEffect, useMemo, useState } from "react";
import { FLOOR_VIEWBOX, ROOMS } from "@/lib/team-office/roster";
import type { BoardMember } from "@/lib/team-office/types";
import { CharacterAvatar } from "@/components/team-office/character-avatar";
import {
  planHandoffs,
  poseFor,
  propPosition,
  useHandoffClock,
  type HandoffPlan,
} from "@/lib/team-office/handoffs";

declare global {
  interface Window {
    __teamOfficeRestartHandoff?: () => void;
  }
}

function Plant({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <rect x={-8} y={16} width={16} height={12} rx={2} fill="#3a3228" />
      <ellipse cx={0} cy={8} rx={11} ry={8} fill="#0f4a4e" />
      <ellipse cx={-6} cy={2} rx={7} ry={10} fill="#089fac" opacity={0.85} />
      <ellipse cx={6} cy={1} rx={7} ry={11} fill="#0a6b74" />
      <ellipse cx={0} cy={-4} rx={6} ry={9} fill="#0d7c86" />
    </g>
  );
}

function Sofa({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={0} y={10} width={110} height={28} rx={6} fill="#2a2230" />
      <rect x={0} y={0} width={18} height={30} rx={5} fill="#352a3c" />
      <rect x={92} y={0} width={18} height={30} rx={5} fill="#352a3c" />
      <rect x={20} y={4} width={34} height={18} rx={4} fill="#3d3346" />
      <rect x={56} y={4} width={34} height={18} rx={4} fill="#3d3346" />
    </g>
  );
}

function Bookshelf({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={0} y={0} width={44} height={56} rx={2} fill="#2c261e" stroke="#4a4034" />
      <rect x={4} y={6} width={12} height={16} fill="#ff6a32" opacity={0.8} />
      <rect x={18} y={6} width={10} height={16} fill="#089fac" opacity={0.75} />
      <rect x={30} y={6} width={10} height={16} fill="#8b93a7" />
      <rect x={4} y={28} width={16} height={16} fill="#4a5568" />
      <rect x={22} y={28} width={18} height={16} fill="#8b3a22" opacity={0.85} />
    </g>
  );
}

function MeetingTable({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={0} y={16} width={280} height={70} rx={12} fill="#3a3228" stroke="#5a4c3c" />
      <rect x={8} y={22} width={264} height={58} rx={10} fill="#2c261e" />
      {[30, 90, 150, 210].map((cx) => (
        <rect key={`n-${cx}`} x={cx} y={0} width={22} height={14} rx={3} fill="#252b38" />
      ))}
      {[30, 90, 150, 210].map((cx) => (
        <rect key={`s-${cx}`} x={cx} y={88} width={22} height={14} rx={3} fill="#252b38" />
      ))}
    </g>
  );
}

function Rug({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  return <rect x={x} y={y} width={w} height={h} rx={16} fill="#1a1520" stroke="#2a2230" strokeWidth={1} opacity={0.9} />;
}

function HandoffFolder({ plan, t }: { plan: HandoffPlan; t: number }) {
  const p = propPosition(t, plan.prop);
  if (!p.visible) return null;
  const s = p.mid ? 1.15 : 1;
  return (
    <g
      transform={`translate(${p.x} ${p.y}) scale(${s})`}
      data-handoff-prop={p.mid ? "mid" : "carry"}
      pointerEvents="none"
    >
      <ellipse cx={0} cy={22} rx={28} ry={8} fill="rgba(0,0,0,0.38)" />
      {p.mid ? <ellipse cx={0} cy={0} rx={46} ry={32} fill="rgba(255,106,50,0.32)" /> : null}
      <rect x={-28} y={-24} width={56} height={40} rx={4} fill="#f3e1c8" stroke="#ff6a32" strokeWidth={3.2} />
      <rect x={-28} y={-24} width={56} height={10} rx={4} fill="#ff6a32" />
      <rect x={-18} y={-8} width={36} height={3.2} fill="#c45c20" opacity={0.8} />
      <rect x={-16} y={-1} width={32} height={3.2} fill="#c45c20" opacity={0.55} />
      <rect x={-14} y={6} width={28} height={3.2} fill="#c45c20" opacity={0.35} />
    </g>
  );
}

export function OfficeFloor(props: {
  members: BoardMember[];
  selectedId: string | null;
  dimIds?: Set<string>;
  statusLabel: (member: BoardMember) => string;
  onSelect: (id: string) => void;
  ariaLabel: string;
}) {
  const { members, selectedId, dimIds, statusLabel, onSelect, ariaLabel } = props;
  const plans = useMemo(() => planHandoffs(members), [members]);
  const [epoch, setEpoch] = useState(0);
  const t = useHandoffClock(plans.length > 0, epoch);

  useEffect(() => {
    window.__teamOfficeRestartHandoff = () => setEpoch((value) => value + 1);
    return () => {
      delete window.__teamOfficeRestartHandoff;
    };
  }, []);

  const poses = useMemo(() => {
    const map = new Map<string, ReturnType<typeof poseFor>>();
    for (const plan of plans) {
      map.set(plan.giverId, poseFor("giver", t, plan.giverWalkX, plan.giverWalkY));
      map.set(plan.receiverId, poseFor("receiver", t, plan.receiverWalkX, plan.receiverWalkY));
    }
    return map;
  }, [plans, t]);

  return (
    <svg
      viewBox={`0 0 ${FLOOR_VIEWBOX.w} ${FLOOR_VIEWBOX.h}`}
      width="100%"
      role="img"
      aria-label={ariaLabel}
      className="block w-full"
      data-handoff-t={t.toFixed(3)}
      onClick={() => onSelect("")}
    >
      <defs>
        <pattern id="team-office-tiles" width="32" height="32" patternUnits="userSpaceOnUse">
          <rect width="32" height="32" fill="#121826" />
          <path d="M 32 0 L 0 0 0 32" fill="none" stroke="#1a2230" strokeWidth="1" />
        </pattern>
      </defs>
      <rect x={0} y={0} width={FLOOR_VIEWBOX.w} height={FLOOR_VIEWBOX.h} fill="url(#team-office-tiles)" />

      {ROOMS.map((room) => (
        <g key={room.id}>
          <rect
            x={room.x}
            y={room.y}
            width={room.w}
            height={room.h}
            rx={16}
            fill="#161b27"
            stroke="#2a3142"
            strokeWidth={2}
          />
          <rect
            x={room.x + 10}
            y={room.y + 10}
            width={room.w - 20}
            height={room.h - 20}
            rx={12}
            fill="#141924"
            stroke="#1e2533"
          />
          <text
            x={room.x + 22}
            y={room.y + 36}
            fill="#8b93a7"
            style={{ fontSize: 15, fontFamily: "inherit", fontWeight: 600, letterSpacing: "0.04em" }}
          >
            {room.label.toUpperCase()}
          </text>
        </g>
      ))}

      <Rug x={48} y={64} w={160} h={90} />
      <Sofa x={58} y={86} />
      <Plant x={350} y={80} />
      <Bookshelf x={48} y={200} />

      <Plant x={490} y={80} />
      <Bookshelf x={880} y={70} />
      <Plant x={900} y={230} />

      <rect x={1000} y={70} width={90} height={56} rx={4} fill="#1c2230" stroke="#2a3142" />
      <rect x={1008} y={78} width={74} height={6} rx={1} fill="#ff6a32" opacity={0.7} />
      <rect x={1008} y={90} width={54} height={4} rx={1} fill="#8b93a7" />
      <rect x={1008} y={100} width={62} height={4} rx={1} fill="#8b93a7" />
      <Plant x={1390} y={80} />

      <Plant x={80} y={390} />
      <rect x={480} y={400} width={40} height={28} rx={4} fill="#252b38" />
      <rect x={480} y={436} width={40} height={28} rx={4} fill="#252b38" />

      <Plant x={620} y={390} />
      <Plant x={1410} y={390} />

      <MeetingTable x={980} y={730} />
      <Plant x={80} y={760} />
      <Plant x={1410} y={760} />

      {members.map((member) => {
        const status = member.status;
        const showBadge = status === "working" || status === "blocked" || status === "waiting";
        return (
          <CharacterAvatar
            key={member.id}
            member={member}
            selected={member.id === selectedId}
            label={member.seat}
            statusLabel={statusLabel(member)}
            showBadge={showBadge}
            dimmed={dimIds?.has(member.id) ?? false}
            handoff={poses.get(member.id)}
            onSelect={(id) => onSelect(id || "")}
          />
        );
      })}

      {plans.map((plan) => (
        <HandoffFolder key={`${plan.giverId}-${plan.receiverId}`} plan={plan} t={t} />
      ))}
    </svg>
  );
}
