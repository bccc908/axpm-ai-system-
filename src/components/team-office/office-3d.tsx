"use client";

import { Component, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  planHandoffs,
  poseFor,
  useHandoffClock,
} from "@/lib/team-office/handoffs";
import type { BoardMember } from "@/lib/team-office/types";
import { OfficeScene } from "@/components/team-office/office-scene";

declare global {
  interface Window {
    __teamOfficeRestartHandoff?: () => void;
  }
}

function hasWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      canvas.getContext("webgl2") ||
        canvas.getContext("webgl") ||
        canvas.getContext("experimental-webgl"),
    );
  } catch {
    return false;
  }
}

class SceneErrorBoundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  return reduced;
}

export function Office3DView(props: {
  members: BoardMember[];
  selectedId: string | null;
  statusLabel: (member: BoardMember) => string;
  onSelect: (id: string) => void;
  ariaLabel: string;
  resetNonce: number;
  onUnavailable: () => void;
}) {
  const { members, selectedId, statusLabel, onSelect, ariaLabel, resetNonce, onUnavailable } = props;
  const [supported, setSupported] = useState<boolean | null>(null);
  const reducedMotion = usePrefersReducedMotion();
  const [epoch, setEpoch] = useState(0);
  const plans = useMemo(() => planHandoffs(members), [members]);
  const t = useHandoffClock(plans.length > 0, epoch);

  useEffect(() => {
    const ok = hasWebGL();
    setSupported(ok);
    if (!ok) onUnavailable();
    // Check once when the 3D view mounts. Parent may pass a new callback each render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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

  if (supported !== true) {
    return <div className="h-[min(56vh,580px)] w-full rounded-md bg-[#111521]" aria-hidden />;
  }

  return (
    <SceneErrorBoundary onError={onUnavailable}>
      <OfficeScene
        members={members}
        selectedId={selectedId}
        statusLabel={statusLabel}
        onSelect={onSelect}
        poses={poses}
        plans={plans}
        t={t}
        reducedMotion={reducedMotion}
        resetNonce={resetNonce}
        ariaLabel={ariaLabel}
      />
    </SceneErrorBoundary>
  );
}
