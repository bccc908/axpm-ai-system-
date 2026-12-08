import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  inferStatus,
  loadTeamOfficeBoard,
  matchMember,
  NO_OPEN_TASK,
  UNKNOWN,
} from "@/lib/team-office/read-team-files";

const dirs: string[] = [];

function fixture(): string {
  const dir = mkdtempSync(join(tmpdir(), "team-files-"));
  dirs.push(dir);
  mkdirSync(join(dir, "01-tasks"));
  mkdirSync(join(dir, "02-library"));
  mkdirSync(join(dir, "99-archive"));
  return dir;
}

afterEach(() => {
  while (dirs.length) {
    const dir = dirs.pop();
    if (dir) rmSync(dir, { recursive: true, force: true });
  }
});

describe("matchMember / inferStatus", () => {
  it("matches a bracketed owner line without inventing a different bot", () => {
    const hit = matchMember("【Builder｜ISTP】 for the plan (then implementation only after Kayden approves).");
    expect(hit?.id).toBe("builder");
    expect(matchMember("nobody in particular")).toBeNull();
  });

  it("reads only clear status words", () => {
    expect(inferStatus("The work is blocked on a missing key.")).toBe("blocked");
    expect(inferStatus("Waiting on Kayden to confirm the plan.")).toBe("waiting");
    expect(inferStatus("Implementation is in progress.")).toBe("working");
    expect(inferStatus("CEO assigned the brief and handed it over.")).toBeNull();
    expect(
      inferStatus(
        "Add the Team office board (office floor + org-chart toggle, plus blocked/waiting/working and this week’s usage) into the existing AXPM admin.",
      ),
    ).toBeNull();
  });
});

describe("loadTeamOfficeBoard", () => {
  it("shows 未知 for tasks, files, status, and usage when the directory is missing", () => {
    const board = loadTeamOfficeBoard("/tmp/does-not-exist-team-files-axpm");
    expect(board.sourceAvailable).toBe(false);
    expect(board.usage).toBeNull();
    expect(board.dailySpend).toBeNull();
    expect(board.members).toHaveLength(13);
    expect(board.members.every((member) => member.status === "unknown")).toBe(true);
    expect(board.members.every((member) => member.task === UNKNOWN)).toBe(true);
    expect(board.members.every((member) => member.artifact === UNKNOWN)).toBe(true);
  });

  it("marks an assigned bot as working when no status is stated, and others idle", () => {
    const dir = fixture();
    const folder = join(dir, "01-tasks", "1124-team-office-axpm-admin");
    mkdirSync(folder);
    writeFileSync(
      join(folder, "brief-v1.md"),
      [
        "# Brief v1",
        "- Goal: Add the Team office board (plus blocked/waiting/working and this week’s usage) into the existing AXPM admin.",
        "- Owner: 【Builder｜ISTP】 for the plan (then implementation only after Kayden approves).",
        "- Deadline: plan this week.",
      ].join("\n"),
      "utf8",
    );
    writeFileSync(
      join(folder, "log.md"),
      "- 2026-11-24 11:54 | CEO → 【Builder｜ISTP】 | start local Mac implementation only\n",
      "utf8",
    );
    writeFileSync(join(folder, "Builder-team-office-axpm-plan-v1.md"), "# plan\n", "utf8");

    const archive = join(dir, "99-archive", "1124-bot-team-boundaries");
    mkdirSync(archive);
    writeFileSync(join(archive, "brief-v1.md"), "- Owner: Kayden · CEO\n- Goal: Boundaries.\n", "utf8");
    writeFileSync(join(archive, "CEO-bot-boundaries-v1.md"), "# boundaries\n", "utf8");
    writeFileSync(
      join(archive, "log.md"),
      [
        "- 2026-11-24 11:00 Asia/Shanghai | CEO → Kayden | /workspace/team-files/01-tasks/1124-bot-team-boundaries/CEO-bot-boundaries-v1.md",
        "- 2026-11-24 11:06 Asia/Shanghai | CEO filed this completed task | /workspace/team-files/01-tasks/1124-bot-team-boundaries/",
      ].join("\n"),
      "utf8",
    );

    const board = loadTeamOfficeBoard(dir);
    expect(board.sourceAvailable).toBe(true);
    expect(board.usage).toBeNull();

    const builder = board.members.find((member) => member.id === "builder");
    expect(builder?.status).toBe("working");
    expect(builder?.task).toContain("Team office board");
    expect(builder?.artifact).toBe("01-tasks/1124-team-office-axpm-admin/Builder-team-office-axpm-plan-v1.md");

    const ceo = board.members.find((member) => member.id === "ceo");
    expect(ceo?.status).toBe("idle");
    expect(ceo?.task).toBe(NO_OPEN_TASK);
    expect(ceo?.artifact).toBe("99-archive/1124-bot-team-boundaries/CEO-bot-boundaries-v1.md");

    const hr = board.members.find((member) => member.id === "hr");
    expect(hr?.status).toBe("idle");
    expect(hr?.task).toBe(NO_OPEN_TASK);
    expect(hr?.artifact).toBe(UNKNOWN);
  });

  it("uses clear blocked wording from the brief", () => {
    const dir = fixture();
    const folder = join(dir, "01-tasks", "1124-blocked-example");
    mkdirSync(folder);
    writeFileSync(
      join(folder, "brief-v1.md"),
      "- Goal: Fix the login screen.\n- Owner: 【Website Designer｜ISFP】\n- Status: blocked on missing brand assets.\n",
      "utf8",
    );
    const board = loadTeamOfficeBoard(dir);
    const designer = board.members.find((member) => member.id === "designer");
    expect(designer?.status).toBe("blocked");
    expect(designer?.task).toBe("Fix the login screen.");
  });

  it("reads this week's usage only from a team-files usage file", () => {
    const dir = fixture();
    writeFileSync(
      join(dir, "02-library", "usage-week.json"),
      JSON.stringify({ value: "12%", detail: "From a recorded check. Resets Sunday." }),
      "utf8",
    );
    const board = loadTeamOfficeBoard(dir);
    expect(board.usage).toEqual({ value: "12%", detail: "From a recorded check. Resets Sunday." });
  });

  it("does not treat this week's usage as daily spend", () => {
    const dir = fixture();
    writeFileSync(
      join(dir, "02-library", "usage-week.json"),
      JSON.stringify({ value: "12%", detail: "From a recorded check. Resets Sunday." }),
      "utf8",
    );
    const board = loadTeamOfficeBoard(dir);
    expect(board.usage).toEqual({ value: "12%", detail: "From a recorded check. Resets Sunday." });
    expect(board.dailySpend).toBeNull();
  });

  it("reads daily spend only from a dedicated usage-day file", () => {
    const dir = fixture();
    writeFileSync(
      join(dir, "02-library", "usage-day.json"),
      JSON.stringify({ value: "$4.20", detail: "Recorded daily usage." }),
      "utf8",
    );
    const board = loadTeamOfficeBoard(dir);
    expect(board.dailySpend).toEqual({ value: "$4.20", detail: "Recorded daily usage." });
  });
});
