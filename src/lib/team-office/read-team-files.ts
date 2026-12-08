import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { MEMBERS, type MemberConfig } from "@/lib/team-office/roster";
import {
  NO_OPEN_TASK,
  UNKNOWN,
  type BoardMember,
  type MemberStatus,
  type TeamOfficeBoard,
  type UsageSnapshot,
} from "@/lib/team-office/types";

export {
  NO_OPEN_TASK,
  UNKNOWN,
  type BoardMember,
  type MemberStatus,
  type TeamOfficeBoard,
  type UsageSnapshot,
};

const BRIEF_RE = /^brief-v(\d+)\.md$/i;
const DELIVERABLE_RE = /^(.+)-v\d+\.(md|mdx|txt)$/i;
const SKIP_NAMES = new Set(["brief-v1.md", "log.md", "readme.md"]);

function formatAsOf(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Shanghai",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "";
  const day = String(Number(get("day")));
  return `${day} ${get("month")} ${get("year")}, ${get("hour")}:${get("minute")} ${get("dayPeriod")?.toUpperCase() ?? ""} Asia/Shanghai`.replace(
    /\s+/g,
    " ",
  );
}

function readText(path: string): string | null {
  try {
    return readFileSync(path, "utf8");
  } catch {
    return null;
  }
}

function listDirs(path: string): string[] {
  try {
    return readdirSync(path, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && !entry.name.startsWith("."))
      .map((entry) => entry.name)
      .sort();
  } catch {
    return [];
  }
}

function listFiles(path: string): string[] {
  try {
    return readdirSync(path, { withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => entry.name);
  } catch {
    return [];
  }
}

function latestBrief(folder: string): { version: number; path: string; text: string } | null {
  let best: { version: number; path: string; text: string } | null = null;
  for (const name of listFiles(folder)) {
    const match = name.match(BRIEF_RE);
    if (!match) continue;
    const version = Number(match[1]);
    const path = join(folder, name);
    const text = readText(path);
    if (text == null) continue;
    if (!best || version > best.version) best = { version, path, text };
  }
  return best;
}

function briefOwner(text: string): string | null {
  const line = text.split(/\r?\n/).find((row) => /^\s*[-*]?\s*owner\s*:/i.test(row));
  if (!line) return null;
  const value = line.replace(/^\s*[-*]?\s*owner\s*:\s*/i, "").trim();
  return value || null;
}

function briefGoal(text: string): string | null {
  const line = text.split(/\r?\n/).find((row) => /^\s*[-*]?\s*goal\s*:/i.test(row));
  if (!line) return null;
  const value = line.replace(/^\s*[-*]?\s*goal\s*:\s*/i, "").trim();
  return value || null;
}

/** Longest unique roster match; requires a real name/id/seat hit, not a generic "CEO" alone in a sentence. */
export function matchMember(text: string, members: MemberConfig[] = MEMBERS): MemberConfig | null {
  const raw = text.trim();
  if (!raw) return null;
  const lower = raw.toLowerCase();
  const hits: { member: MemberConfig; score: number }[] = [];
  for (const member of members) {
    const name = member.name.toLowerCase();
    const seat = member.seat.toLowerCase();
    const id = member.id.toLowerCase();
    if (lower.includes(name)) {
      hits.push({ member, score: name.length + 100 });
      continue;
    }
    // Bracket role names should match even if the owner line has extra words.
    if (name.startsWith("【") && lower.includes(name)) {
      hits.push({ member, score: name.length + 100 });
      continue;
    }
    if (seat.length >= 4 && new RegExp(`(?:^|[^a-z0-9])${escapeReg(seat)}(?:$|[^a-z0-9])`, "i").test(raw)) {
      hits.push({ member, score: seat.length + 20 });
      continue;
    }
    if (new RegExp(`(?:^|[^a-z0-9])${escapeReg(id)}(?:$|[^a-z0-9])`, "i").test(raw)) {
      hits.push({ member, score: id.length });
    }
  }
  if (hits.length === 0) return null;
  hits.sort((a, b) => b.score - a.score);
  return hits[0].member;
}

function escapeReg(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function inferStatus(text: string): MemberStatus | null {
  // An explicit Status: line wins, and must be read from that value only.
  const field = text.match(/^\s*[-*]?\s*status\s*:\s*(.+)$/im);
  if (field) {
    const fromField = classifyStatus(field[1]);
    if (fromField) return fromField;
  }
  return classifyStatus(text);
}

function classifyStatus(text: string): MemberStatus | null {
  // Feature lists like "blocked/waiting/working" are labels, not a task status.
  const cleaned = text.replace(/blocked\s*\/\s*waiting\s*\/\s*working/gi, " ");
  const lower = cleaned.toLowerCase();
  const blocked =
    /\b(?:is|are|currently)\s+blocked\b/.test(lower) ||
    /\bblocked\s+(?:on|by)\b/.test(lower) ||
    /\bstatus:\s*blocked\b/.test(lower) ||
    /阻塞/.test(cleaned) ||
    /卡住/.test(cleaned);
  const waiting =
    /\bwaiting on (you|kayden)\b/.test(lower) ||
    /等待你/.test(cleaned) ||
    /等待 kayden/i.test(cleaned) ||
    /等你确认/.test(cleaned);
  const working =
    /\bin progress\b/.test(lower) ||
    /\bstatus:\s*working\b/.test(lower) ||
    /进行中/.test(cleaned) ||
    /实施中/.test(cleaned);
  if (blocked) return "blocked";
  if (waiting) return "waiting";
  if (working) return "working";
  return null;
}

function collectStatusText(briefText: string, logText: string | null): string {
  return [briefText, logText ?? ""].join("\n");
}

function newestDeliverable(folder: string, root: string): { path: string; mtime: number } | null {
  let best: { path: string; mtime: number } | null = null;
  for (const name of listFiles(folder)) {
    if (SKIP_NAMES.has(name.toLowerCase())) continue;
    if (BRIEF_RE.test(name)) continue;
    if (!DELIVERABLE_RE.test(name)) continue;
    const full = join(folder, name);
    let mtime = 0;
    try {
      mtime = statSync(full).mtimeMs;
    } catch {
      continue;
    }
    if (!best || mtime > best.mtime) {
      best = { path: relative(root, full).replaceAll("\\", "/"), mtime };
    }
  }
  return best;
}

function deliverableBelongsTo(fileName: string, member: MemberConfig): boolean {
  const base = fileName.split("/").pop() ?? "";
  const lower = base.toLowerCase();
  if (lower.startsWith(`${member.seat.toLowerCase()}-`)) return true;
  if (lower.startsWith(`${member.id.toLowerCase()}-`)) return true;
  if (base.startsWith("CEO-") && member.id === "ceo") return true;
  if (base.startsWith("Builder-") && member.id === "builder") return true;
  return matchMember(base)?.id === member.id;
}

function pathsFromLog(logText: string, root: string, member: MemberConfig): string[] {
  const found: string[] = [];
  for (const line of logText.split(/\r?\n/)) {
    const pipe = line.split("|").map((part) => part.trim());
    if (pipe.length < 3) continue;
    const filePart = pipe[pipe.length - 1];
    if (!filePart || filePart === "file path") continue;
    const who = pipe.length >= 2 ? pipe[1] : "";
    const involved = matchMember(who)?.id === member.id;
    const named =
      filePart.includes(member.name) ||
      deliverableBelongsTo(filePart, member) ||
      matchMember(filePart)?.id === member.id;
    if (!involved && !named) continue;
    const rel = normalizeListedPath(filePart, root);
    if (rel) found.push(rel);
  }
  return found;
}

function normalizeListedPath(listed: string, root: string): string | null {
  const cleaned = listed.replace(/^`|`$/g, "").trim();
  if (!cleaned || cleaned.toLowerCase() === "file path") return null;
  const markers = ["team-files/", "01-tasks/", "99-archive/", "02-library/"];
  let rel = cleaned;
  for (const marker of markers) {
    const at = cleaned.indexOf(marker);
    if (at >= 0) {
      rel = marker === "team-files/" ? cleaned.slice(at + "team-files/".length) : cleaned.slice(at);
      break;
    }
  }
  const full = join(root, rel);
  if (existsSync(full)) return rel.replaceAll("\\", "/");
  if (existsSync(cleaned)) return relative(root, cleaned).replaceAll("\\", "/");
  return rel.replaceAll("\\", "/");
}

function readDailySpend(root: string): UsageSnapshot | null {
  const jsonPath = join(root, "02-library", "usage-day.json");
  const mdPath = join(root, "02-library", "usage-day.md");
  if (existsSync(jsonPath)) {
    const text = readText(jsonPath);
    if (!text) return null;
    try {
      const data = JSON.parse(text) as { value?: unknown; detail?: unknown };
      const value = typeof data.value === "string" ? data.value.trim() : "";
      const detail = typeof data.detail === "string" ? data.detail.trim() : "";
      if (!value) return null;
      return { value, detail };
    } catch {
      return null;
    }
  }
  if (existsSync(mdPath)) {
    const text = readText(mdPath);
    if (!text) return null;
    const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    if (lines.length === 0) return null;
    const value = lines[0].replace(/^#\s*/, "");
    if (!value) return null;
    return { value, detail: lines.slice(1).join(" ") };
  }
  return null;
}

function readUsage(root: string): UsageSnapshot | null {
  const jsonPath = join(root, "02-library", "usage-week.json");
  const mdPath = join(root, "02-library", "usage-week.md");
  if (existsSync(jsonPath)) {
    const text = readText(jsonPath);
    if (!text) return null;
    try {
      const data = JSON.parse(text) as { value?: unknown; weekShare?: unknown; detail?: unknown };
      const value = typeof data.value === "string" ? data.value.trim() : typeof data.weekShare === "string" ? data.weekShare.trim() : "";
      const detail = typeof data.detail === "string" ? data.detail.trim() : "";
      if (!value) return null;
      return { value, detail };
    } catch {
      return null;
    }
  }
  if (existsSync(mdPath)) {
    const text = readText(mdPath);
    if (!text) return null;
    const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    if (lines.length === 0) return null;
    const value = lines[0].replace(/^#\s*/, "");
    if (!value) return null;
    return { value, detail: lines.slice(1).join(" ") };
  }
  return null;
}

type OpenAssignment = {
  folderName: string;
  goal: string | null;
  statusText: string;
  artifact: string | null;
};

function loadAssignments(root: string): Map<string, OpenAssignment> {
  const assigned = new Map<string, OpenAssignment>();
  const tasksDir = join(root, "01-tasks");
  for (const folderName of listDirs(tasksDir)) {
    const folder = join(tasksDir, folderName);
    const brief = latestBrief(folder);
    if (!brief) continue;
    const ownerText = briefOwner(brief.text);
    if (!ownerText) continue;
    const member = matchMember(ownerText);
    if (!member) continue;
    const logText = readText(join(folder, "log.md"));
    const deliverable = newestDeliverable(folder, root);
    const logPaths = logText ? pathsFromLog(logText, root, member) : [];
    const artifact = deliverable?.path ?? logPaths.at(-1) ?? null;
    assigned.set(member.id, {
      folderName,
      goal: briefGoal(brief.text),
      statusText: collectStatusText(brief.text, logText),
      artifact,
    });
  }
  return assigned;
}

function latestArchivedArtifact(root: string, member: MemberConfig): string | null {
  const archiveDir = join(root, "99-archive");
  let best: { path: string; mtime: number } | null = null;
  for (const folderName of listDirs(archiveDir)) {
    const folder = join(archiveDir, folderName);
    const deliverable = newestDeliverable(folder, root);
    const logText = readText(join(folder, "log.md"));
    const brief = latestBrief(folder);
    const fileName = deliverable?.path.split("/").pop() ?? "";
    const mentions =
      (brief && matchMember(briefOwner(brief.text) ?? "")?.id === member.id) ||
      (logText && pathsFromLog(logText, root, member).length > 0) ||
      (deliverable && deliverableBelongsTo(deliverable.path, member));
    if (!mentions) continue;
    const candidates = [
      deliverable,
      ...(logText ? pathsFromLog(logText, root, member).map((path) => ({ path, mtime: 0 })) : []),
    ].filter(Boolean) as { path: string; mtime: number }[];
    for (const candidate of candidates) {
      let mtime = candidate.mtime;
      if (!mtime) {
        try {
          mtime = statSync(join(root, candidate.path)).mtimeMs;
        } catch {
          mtime = 0;
        }
      }
      if (!best || mtime > best.mtime) best = { path: candidate.path, mtime };
    }
  }
  return best?.path ?? null;
}

export function loadTeamOfficeBoard(
  root = process.env.TEAM_FILES_DIR?.trim() || "",
  now = new Date(),
): TeamOfficeBoard {
  const asOf = formatAsOf(now);
  if (!root || !existsSync(root) || !statSync(root).isDirectory()) {
    return {
      members: MEMBERS.map((member) => ({
        ...member,
        status: "unknown",
        task: UNKNOWN,
        artifact: UNKNOWN,
      })),
      asOf,
      sourcePath: root || null,
      sourceAvailable: false,
      usage: null,
      dailySpend: null,
    };
  }

  const assigned = loadAssignments(root);
  const usage = readUsage(root);
  const dailySpend = readDailySpend(root);
  const members: BoardMember[] = MEMBERS.map((member) => {
    const open = assigned.get(member.id);
    if (!open) {
      return {
        ...member,
        status: "idle",
        task: NO_OPEN_TASK,
        artifact: latestArchivedArtifact(root, member) ?? UNKNOWN,
      };
    }
    const stated = inferStatus(open.statusText);
    const status: MemberStatus = stated ?? "working";
    return {
      ...member,
      status,
      task: open.goal || open.folderName,
      artifact: open.artifact ?? UNKNOWN,
    };
  });

  return {
    members,
    asOf,
    sourcePath: root,
    sourceAvailable: true,
    usage,
    dailySpend,
  };
}
