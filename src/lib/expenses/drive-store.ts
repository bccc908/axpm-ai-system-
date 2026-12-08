import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { driveImportsPath, snapshotPath } from "@/lib/expenses/paths";
import type { DriveImports, DriveSnapshot, EvidenceFile, LedgerEntry, UnusedSource } from "@/lib/expenses/types";

function readJson<T>(path: string): T | null {
  try {
    if (!existsSync(path)) return null;
    return JSON.parse(readFileSync(path, "utf8")) as T;
  } catch {
    return null;
  }
}

export function readDriveSnapshot(root?: string): DriveSnapshot | null {
  const snapshot = readJson<DriveSnapshot>(snapshotPath(root));
  if (!snapshot || !Array.isArray(snapshot.entries)) return null;
  return snapshot;
}

export function readDriveImports(root?: string): DriveImports | null {
  const data = readJson<DriveImports>(driveImportsPath(root));
  if (!data) return null;
  return {
    lastSyncAt: typeof data.lastSyncAt === "string" ? data.lastSyncAt : "",
    sourceFolder: data.sourceFolder,
    readOnly: true,
    entries: Array.isArray(data.entries) ? data.entries : [],
    evidence: Array.isArray(data.evidence) ? data.evidence : [],
    unusedSources: Array.isArray(data.unusedSources) ? data.unusedSources : [],
    skipped: Array.isArray(data.skipped) ? data.skipped : [],
    notes: Array.isArray(data.notes) ? data.notes : [],
  };
}

export function writeDriveImports(data: DriveImports, root?: string): void {
  const path = driveImportsPath(root);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(data, null, 2)}\n`, "utf8");
}

export function emptyDriveImports(sourceFolder: DriveImports["sourceFolder"], lastSyncAt: string): DriveImports {
  return {
    lastSyncAt,
    sourceFolder,
    readOnly: true,
    entries: [],
    evidence: [],
    unusedSources: [],
    skipped: [],
    notes: [],
  };
}

function keyOf(url: string, name?: string): string {
  return `${url}::${name ?? ""}`;
}

export function mergeUniqueEvidence(base: EvidenceFile[], extra: EvidenceFile[]): EvidenceFile[] {
  const seen = new Set(base.map((file) => keyOf(file.url, file.name)));
  const out = [...base];
  for (const file of extra) {
    const key = keyOf(file.url, file.name);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(file);
  }
  return out;
}

export function mergeUniqueUnused(base: UnusedSource[], extra: UnusedSource[]): UnusedSource[] {
  const seen = new Set(base.map((file) => file.url));
  const out = [...base];
  for (const file of extra) {
    if (seen.has(file.url)) continue;
    seen.add(file.url);
    out.push(file);
  }
  return out;
}

export function mergeUniqueEntries(base: LedgerEntry[], extra: LedgerEntry[]): LedgerEntry[] {
  const seen = new Set(base.map((entry) => entry.id));
  const out = [...base];
  for (const entry of extra) {
    if (seen.has(entry.id)) continue;
    seen.add(entry.id);
    out.push(entry);
  }
  return out;
}
