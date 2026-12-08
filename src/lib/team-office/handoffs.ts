import { useEffect, useState } from "react";
import type { BoardMember } from "@/lib/team-office/types";

/** Matches the figure scale in CharacterAvatar. */
export const AVATAR_SCALE = 1.42;
export const HANDOFF_DURATION_MS = 12000;

export type HandoffPlan = {
  giverId: string;
  receiverId: string;
  giverWalkX: number;
  giverWalkY: number;
  receiverWalkX: number;
  receiverWalkY: number;
  prop: {
    giverDesk: { x: number; y: number };
    giverStand: { x: number; y: number };
    giverOffer: { x: number; y: number };
    mid: { x: number; y: number };
    receiverTake: { x: number; y: number };
    receiverDesk: { x: number; y: number };
  };
};

export type HandoffPhase = "sit" | "stand" | "walk" | "reach";

export type CharacterHandoffView = {
  role: "giver" | "receiver";
  x: number;
  y: number;
  phase: HandoffPhase;
  stride: number;
  reach: number;
};

export type PropPoint = { x: number; y: number; visible: boolean; mid: boolean };

function dist(a: { x: number; y: number }, b: { x: number; y: number }) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function clamp01(t: number) {
  return Math.max(0, Math.min(1, t));
}

function smooth(a: number, b: number, t: number) {
  const x = clamp01((t - a) / Math.max(0.0001, b - a));
  return x * x * (3 - 2 * x);
}

function lerp(
  a: { x: number; y: number },
  b: { x: number; y: number },
  u: number,
) {
  return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u };
}

function makePlan(giver: BoardMember, receiver: BoardMember): HandoffPlan {
  // Meet just in front of the receiver desk so both figures and the folder
  // share one clear spot, instead of passing in a distant mid-aisle gap.
  const vx = giver.x - receiver.x;
  const vy = giver.y - receiver.y;
  const len = Math.hypot(vx, vy) || 1;
  const toward = { x: vx / len, y: vy / len };
  const meetDist = Math.min(90, Math.max(70, len * 0.28));
  const mid = {
    x: receiver.x + toward.x * meetDist,
    y: receiver.y + toward.y * meetDist,
  };
  const sep = 48;
  const giverEnd = {
    x: mid.x + toward.x * (sep / 2),
    y: mid.y + toward.y * (sep / 2),
  };
  const receiverEnd = {
    x: mid.x - toward.x * (sep / 2),
    y: mid.y - toward.y * (sep / 2),
  };
  const hx = receiverEnd.x - giverEnd.x;
  const hy = receiverEnd.y - giverEnd.y;
  const hlen = Math.hypot(hx, hy) || 1;
  const handReach = 20;
  const giverOffer = {
    x: giverEnd.x + (hx / hlen) * handReach,
    y: giverEnd.y + (hy / hlen) * handReach - 14,
  };
  const receiverTake = {
    x: receiverEnd.x - (hx / hlen) * handReach,
    y: receiverEnd.y - (hy / hlen) * handReach - 14,
  };

  return {
    giverId: giver.id,
    receiverId: receiver.id,
    giverWalkX: (giverEnd.x - giver.x) / AVATAR_SCALE,
    giverWalkY: (giverEnd.y - giver.y) / AVATAR_SCALE,
    receiverWalkX: (receiverEnd.x - receiver.x) / AVATAR_SCALE,
    receiverWalkY: (receiverEnd.y - receiver.y) / AVATAR_SCALE,
    prop: {
      giverDesk: { x: giver.x + 18, y: giver.y + 6 },
      giverStand: { x: giver.x + 16, y: giver.y - 8 },
      giverOffer,
      mid: {
        x: (giverOffer.x + receiverTake.x) / 2,
        y: (giverOffer.y + receiverTake.y) / 2 - 6,
      },
      receiverTake,
      receiverDesk: { x: receiver.x - 16, y: receiver.y + 6 },
    },
  };
}

/**
 * Pair real seats only. Prefer a handoff between working seats;
 * if only one seat is working, that person passes to the nearest idle colleague.
 * Never invent staff or working statuses.
 */
export function planHandoffs(members: BoardMember[]): HandoffPlan[] {
  const working = members.filter((m) => m.status === "working");
  const idle = members.filter((m) => m.status === "idle" || m.status === "unknown");
  const used = new Set<string>();
  const plans: HandoffPlan[] = [];

  const nearest = (from: BoardMember, pool: BoardMember[]) => {
    const available = pool.filter((m) => !used.has(m.id) && m.id !== from.id);
    if (!available.length) return null;
    return available.reduce((best, m) => (dist(from, m) < dist(from, best) ? m : best));
  };

  const leftover = [...working];
  while (leftover.length >= 2) {
    const a = leftover.shift();
    if (!a || used.has(a.id)) continue;
    const b = nearest(a, leftover);
    if (!b) break;
    used.add(a.id);
    used.add(b.id);
    const idx = leftover.findIndex((m) => m.id === b.id);
    if (idx >= 0) leftover.splice(idx, 1);
    plans.push(makePlan(a, b));
  }

  for (const a of working) {
    if (used.has(a.id)) continue;
    const b = nearest(a, idle);
    if (!b) continue;
    used.add(a.id);
    used.add(b.id);
    plans.push(makePlan(a, b));
  }

  return plans;
}

export function poseFor(
  role: "giver" | "receiver",
  t: number,
  walkX: number,
  walkY: number,
): CharacterHandoffView {
  let travel = 0;
  let phase: HandoffPhase = "sit";
  let standLift = 0;

  if (role === "giver") {
    if (t < 0.15) {
      phase = "sit";
    } else if (t < 0.22) {
      phase = "stand";
      standLift = smooth(0.15, 0.22, t) * 7;
    } else if (t < 0.42) {
      phase = "walk";
      travel = smooth(0.22, 0.42, t);
      standLift = 7;
    } else if (t < 0.56) {
      phase = "reach";
      travel = 1;
      standLift = 7;
    } else if (t < 0.8) {
      phase = "walk";
      travel = 1 - smooth(0.56, 0.8, t);
      standLift = 7;
    } else if (t < 0.86) {
      phase = "stand";
      standLift = (1 - smooth(0.8, 0.86, t)) * 7;
    } else {
      phase = "sit";
    }
  } else if (t < 0.16) {
    phase = "sit";
  } else if (t < 0.22) {
    phase = "stand";
    standLift = smooth(0.16, 0.22, t) * 7;
  } else if (t < 0.42) {
    phase = "walk";
    travel = smooth(0.22, 0.42, t);
    standLift = 7;
  } else if (t < 0.56) {
    phase = "reach";
    travel = 1;
    standLift = 7;
  } else if (t < 0.76) {
    phase = "walk";
    travel = 1 - smooth(0.56, 0.76, t);
    standLift = 7;
  } else if (t < 0.82) {
    phase = "stand";
    standLift = (1 - smooth(0.76, 0.82, t)) * 7;
  } else {
    phase = "sit";
  }

  const walking = phase === "walk";
  const stride = walking ? Math.sin(travel * Math.PI * 6) : 0;
  const bob = walking ? Math.abs(Math.sin(travel * Math.PI * 6)) * 3.2 : 0;
  let reach = 0;
  if (phase === "reach") {
    if (t < 0.48) reach = smooth(0.42, 0.48, t);
    else if (t < 0.54) reach = 1;
    else reach = 1 - smooth(0.54, 0.56, t);
  }

  return {
    role,
    x: walkX * travel,
    y: walkY * travel - standLift - bob,
    phase,
    stride,
    reach,
  };
}

export function propPosition(t: number, prop: HandoffPlan["prop"]): PropPoint {
  const bob = (travel: number) => Math.abs(Math.sin(travel * Math.PI * 6)) * 3.2;
  if (t < 0.15) return { ...prop.giverDesk, visible: true, mid: false };
  if (t < 0.22) {
    const p = lerp(prop.giverDesk, prop.giverStand, smooth(0.15, 0.22, t));
    return { ...p, visible: true, mid: false };
  }
  if (t < 0.42) {
    const u = smooth(0.22, 0.42, t);
    const p = lerp(prop.giverStand, prop.giverOffer, u);
    return { x: p.x, y: p.y - bob(u), visible: true, mid: false };
  }
  if (t < 0.48) return { ...prop.giverOffer, visible: true, mid: false };
  if (t < 0.54) {
    const u = smooth(0.48, 0.54, t);
    const p = u < 0.5 ? lerp(prop.giverOffer, prop.mid, u * 2) : lerp(prop.mid, prop.receiverTake, (u - 0.5) * 2);
    return { ...p, visible: true, mid: true };
  }
  if (t < 0.56) return { ...prop.receiverTake, visible: true, mid: false };
  if (t < 0.76) {
    const u = smooth(0.56, 0.76, t);
    const p = lerp(prop.receiverTake, prop.receiverDesk, u);
    return { x: p.x, y: p.y - bob(1 - u) * (1 - u), visible: true, mid: false };
  }
  if (t < 0.96) return { ...prop.receiverDesk, visible: true, mid: false };
  return { ...prop.receiverDesk, visible: false, mid: false };
}

export function useHandoffClock(active: boolean, epoch: number, duration = HANDOFF_DURATION_MS) {
  const [t, setT] = useState(0);

  useEffect(() => {
    if (!active) {
      setT(0);
      return;
    }
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) {
      setT(0);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      setT(((now - start) % duration) / duration);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active, duration, epoch]);

  return t;
}
