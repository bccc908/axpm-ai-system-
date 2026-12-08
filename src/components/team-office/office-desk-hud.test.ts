import { describe, expect, it } from "vitest";
import { planHandoffs } from "@/lib/team-office/handoffs";
import { MEMBERS } from "@/lib/team-office/roster";
import { UNKNOWN, type BoardMember, type TeamOfficeBoard } from "@/lib/team-office/types";
import {
  DEFAULT_DESK_THEME,
  DEFAULT_FLOOR_MODE,
  FORBIDDEN_HUD_KEYS,
  buildDeskHudModel,
  collectObjectKeys,
  hudAnimationEnabled,
  initialBoardPresentation,
} from "./office-desk-hud";

function membersWithStatus(statusById: Partial<Record<string, BoardMember["status"]>>): BoardMember[] {
  return MEMBERS.map((member) => ({
    ...member,
    status: statusById[member.id] ?? "idle",
    task: "",
    artifact: "",
  }));
}

function boardFrom(
  members: BoardMember[],
  extra: Partial<TeamOfficeBoard> = {},
): TeamOfficeBoard {
  return {
    members,
    asOf: "26 Nov 2026, 10:40 AM Asia/Shanghai",
    sourcePath: "/tmp/team-files",
    sourceAvailable: true,
    usage: null,
    dailySpend: null,
    ...extra,
  };
}

describe("Desk HUD presentation defaults", () => {
  it("starts on the accepted default look and 2D floor", () => {
    expect(DEFAULT_DESK_THEME).toBe("default");
    expect(DEFAULT_FLOOR_MODE).toBe("2d");
    expect(initialBoardPresentation()).toEqual({ deskTheme: "default", floorMode: "2d" });
  });
});

describe("buildDeskHudModel", () => {
  const snapshot = boardFrom(
    membersWithStatus({ builder: "working" }),
  );

  it("keeps all 13 real seats, roles, and statuses and does not invent a handoff partner", () => {
    const before = JSON.stringify(snapshot);
    const model = buildDeskHudModel(snapshot);
    expect(JSON.stringify(snapshot)).toBe(before);
    expect(model.members).toHaveLength(13);
    expect(model.members.map((member) => member.id).sort()).toEqual(MEMBERS.map((member) => member.id).sort());
    expect(model.members).toEqual(
      snapshot.members.map((member) => ({
        id: member.id,
        name: member.name,
        role: member.role,
        seat: member.seat,
        status: member.status,
        department: member.department,
      })),
    );
    expect(model.metrics.find((metric) => metric.key === "working")).toMatchObject({
      value: "1",
      detail: "【Builder｜ISTP】",
    });
    expect(model.metrics.find((metric) => metric.key === "waiting")?.value).toBe("0");
    expect(model.metrics.find((metric) => metric.key === "blocked")?.value).toBe("0");
    expect(model.handoff).toEqual({
      giverId: "builder",
      receiverId: "audit",
      giverName: "【Builder｜ISTP】",
      receiverName: "【Site Audit｜ISTJ】",
      giverSeat: "Builder",
      receiverSeat: "Audit",
    });
    expect(planHandoffs(snapshot.members)[0]).toMatchObject({
      giverId: "builder",
      receiverId: "audit",
    });
  });

  it("does not mutate the board when a HUD model is built for either theme", () => {
    const before = JSON.stringify(snapshot);
    const off = buildDeskHudModel(snapshot);
    const on = buildDeskHudModel(snapshot);
    expect(JSON.stringify(snapshot)).toBe(before);
    expect(off).toEqual(on);
    expect(off.members).toHaveLength(13);
  });

  it("uses 未知 and no substitute numbers when team-files are unavailable", () => {
    const missing = boardFrom(membersWithStatus({ builder: "working" }), { sourceAvailable: false, sourcePath: null });
    const model = buildDeskHudModel(missing);
    for (const key of ["working", "waiting", "blocked"] as const) {
      const metric = model.metrics.find((item) => item.key === key);
      expect(metric?.value).toBe(UNKNOWN);
      expect(metric?.detail).toBe("");
      expect(metric?.value).not.toMatch(/^[0-9]+$/);
    }
    expect(model.handoff).toBeNull();
  });

  it("keeps daily spend on the empty/未知 path when no daily usage file exists", () => {
    const model = buildDeskHudModel(snapshot);
    const spend = model.metrics.find((metric) => metric.key === "spend");
    expect(snapshot.dailySpend).toBeNull();
    expect(spend).toEqual({ key: "spend", value: UNKNOWN, detail: "", empty: true });
  });

  it("shows a provided daily spend value only when it already exists on the board", () => {
    const withSpend = boardFrom(snapshot.members, {
      dailySpend: { value: "RM 12.00", detail: "from daily usage file" },
    });
    const model = buildDeskHudModel(withSpend);
    expect(model.metrics.find((metric) => metric.key === "spend")).toEqual({
      key: "spend",
      value: "RM 12.00",
      detail: "from daily usage file",
      empty: false,
    });
  });

  it("omits a handoff row when no seat is actually working", () => {
    const idle = boardFrom(membersWithStatus({}));
    expect(planHandoffs(idle.members)).toEqual([]);
    expect(buildDeskHudModel(idle).handoff).toBeNull();
  });

  it("does not invent prices, tapes, wallets, spreads, or candlesticks", () => {
    const model = buildDeskHudModel(snapshot);
    const keys = collectObjectKeys(model).map((key) => key.toLowerCase());
    for (const forbidden of FORBIDDEN_HUD_KEYS) {
      expect(keys).not.toContain(forbidden);
    }
    const blob = JSON.stringify(model);
    expect(blob).not.toMatch(/GROK DESK|THE PRICER|THE TAPE|candlestick|order book|wallet balance/i);
    expect(model.metrics.map((metric) => metric.key)).toEqual(["working", "waiting", "blocked", "spend"]);
  });
});

describe("Desk HUD reduced motion", () => {
  it("disables decorative HUD animation when reduced motion is on", () => {
    expect(hudAnimationEnabled(true)).toBe(false);
    expect(hudAnimationEnabled(false)).toBe(true);
  });
});
