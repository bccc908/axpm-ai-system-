import { planHandoffs, type HandoffPlan } from "@/lib/team-office/handoffs";
import {
  UNKNOWN,
  type BoardMember,
  type TeamOfficeBoard as BoardData,
} from "@/lib/team-office/types";

export const DEFAULT_DESK_THEME = "default" as const;
export const DEFAULT_FLOOR_MODE = "2d" as const;

export type DeskTheme = "default" | "hud";
export type FloorMode = "2d" | "3d";

/** Keys that must never appear on the HUD model. */
export const FORBIDDEN_HUD_KEYS = [
  "price",
  "pricer",
  "tape",
  "wallet",
  "spread",
  "spreads",
  "candle",
  "candles",
  "candlestick",
  "orderBook",
  "orderbook",
  "market",
  "ticker",
] as const;

export type DeskHudMetric = {
  key: "working" | "waiting" | "blocked" | "spend";
  value: string;
  detail: string;
  empty?: boolean;
};

export type DeskHudHandoff = {
  giverId: string;
  receiverId: string;
  giverName: string;
  receiverName: string;
  giverSeat: string;
  receiverSeat: string;
};

export type DeskHudMember = Pick<
  BoardMember,
  "id" | "name" | "role" | "seat" | "status" | "department"
>;

export type DeskHudModel = {
  asOf: string;
  sourceAvailable: boolean;
  metrics: DeskHudMetric[];
  members: DeskHudMember[];
  handoff: DeskHudHandoff | null;
};

export function initialBoardPresentation(): { deskTheme: DeskTheme; floorMode: FloorMode } {
  return { deskTheme: DEFAULT_DESK_THEME, floorMode: DEFAULT_FLOOR_MODE };
}

function countLabel(value: number, available: boolean): string {
  return available ? String(value) : UNKNOWN;
}

function metricNames(members: BoardMember[], available: boolean): string {
  return available ? members.map((member) => member.name).join(", ") : "";
}

export function buildDeskHudModel(board: BoardData, plans?: HandoffPlan[]): DeskHudModel {
  const working = board.sourceAvailable
    ? board.members.filter((member) => member.status === "working")
    : [];
  const waiting = board.sourceAvailable
    ? board.members.filter((member) => member.status === "waiting")
    : [];
  const blocked = board.sourceAvailable
    ? board.members.filter((member) => member.status === "blocked")
    : [];

  const resolvedPlans = board.sourceAvailable ? (plans ?? planHandoffs(board.members)) : [];
  const first = resolvedPlans[0];
  let handoff: DeskHudHandoff | null = null;
  if (first) {
    const giver = board.members.find((member) => member.id === first.giverId);
    const receiver = board.members.find((member) => member.id === first.receiverId);
    if (giver && receiver) {
      handoff = {
        giverId: giver.id,
        receiverId: receiver.id,
        giverName: giver.name,
        receiverName: receiver.name,
        giverSeat: giver.seat,
        receiverSeat: receiver.seat,
      };
    }
  }

  return {
    asOf: board.asOf,
    sourceAvailable: board.sourceAvailable,
    metrics: [
      {
        key: "working",
        value: countLabel(working.length, board.sourceAvailable),
        detail: metricNames(working, board.sourceAvailable),
      },
      {
        key: "waiting",
        value: countLabel(waiting.length, board.sourceAvailable),
        detail: metricNames(waiting, board.sourceAvailable),
      },
      {
        key: "blocked",
        value: countLabel(blocked.length, board.sourceAvailable),
        detail: metricNames(blocked, board.sourceAvailable),
      },
      {
        key: "spend",
        value: board.dailySpend?.value ?? UNKNOWN,
        detail: board.dailySpend?.detail ?? "",
        empty: !board.dailySpend,
      },
    ],
    members: board.members.map((member) => ({
      id: member.id,
      name: member.name,
      role: member.role,
      seat: member.seat,
      status: member.status,
      department: member.department,
    })),
    handoff,
  };
}

export function hudAnimationEnabled(reducedMotion: boolean): boolean {
  return !reducedMotion;
}

export function collectObjectKeys(value: unknown, acc: Set<string> = new Set()): string[] {
  if (Array.isArray(value)) {
    for (const item of value) collectObjectKeys(item, acc);
    return [...acc];
  }
  if (value && typeof value === "object") {
    for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
      acc.add(key);
      collectObjectKeys(child, acc);
    }
  }
  return [...acc];
}
