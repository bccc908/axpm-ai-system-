import "server-only";

import * as XLSX from "xlsx";
import {
  downloadDriveExcelFile,
  isGoogleServiceAccountConfigured,
  listDriveChildren,
} from "@/lib/integrations/google-drive";
import {
  emptyDriveImports,
  mergeUniqueEntries,
  mergeUniqueEvidence,
  mergeUniqueUnused,
  readDriveImports,
  readDriveSnapshot,
  writeDriveImports,
} from "@/lib/expenses/drive-store";
import { type ListedDriveFile, alreadyImportedFileList, knownDriveIdsFromDisk, planListedFiles } from "@/lib/expenses/drive-plan";
import { parseWorkbookSheets } from "@/lib/expenses/parse-tabular";
import type { DriveImports, EvidenceFile, LedgerEntry, UnusedSource } from "@/lib/expenses/types";
import type { PlannedDriveFile } from "@/lib/expenses/drive-plan";

export const EXPENSES_DRIVE_FOLDER_ID = "1F2we2_AhI9qjRm-6vyJ2xYaFqH492_zy";
export const EXPENSES_DRIVE_FOLDER_URL = `https://drive.google.com/drive/folders/${EXPENSES_DRIVE_FOLDER_ID}`;
export const EXPENSES_DRIVE_FOLDER_NAME = "trip.com china ";

export { knownDriveIdsFromDisk, planListedFiles } from "@/lib/expenses/drive-plan";
export type { PlannedDriveFile } from "@/lib/expenses/drive-plan";

const FOLDER_MIME = "application/vnd.google-apps.folder";
export type DriveSyncCheck = {
  configured: boolean;
  listed: boolean;
  error: string | null;
  folderUrl: string;
  knownFileCount: number;
  alreadyInLedger: Array<{ id: string; name: string; url: string }>;
  newFiles: PlannedDriveFile[];
  skipped: PlannedDriveFile[];
};

export type DriveSyncResult = DriveSyncCheck & {
  importedEntries: number;
  importedEvidence: number;
  unusedAdded: number;
  snapshotEntryCount: number;
};

async function listFolderTree(folderId: string, folderName: string): Promise<
  { ok: true; files: ListedDriveFile[] } | { ok: false; error: string }
> {
  const files: ListedDriveFile[] = [];
  const seen = new Set<string>();

  async function walk(id: string, name: string, depth: number): Promise<string | null> {
    if (depth > 8) return null;
    if (seen.has(id)) return null;
    seen.add(id);
    const listed = await listDriveChildren(id);
    if (!listed.ok) return listed.error;
    for (const child of listed.files) {
      if (child.mimeType === FOLDER_MIME || child.isFolder) {
        const error = await walk(child.id, child.name, depth + 1);
        if (error) return error;
        continue;
      }
      files.push({ ...child, folderName: name });
    }
    return null;
  }

  const error = await walk(folderId, folderName, 0);
  if (error) return { ok: false, error };
  return { ok: true, files };
}

function nowShanghaiIso(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}:${get("second")}+08:00`;
}

function workbookFromBuffer(buffer: Buffer): Array<{ name: string; rows: string[][] }> {
  const workbook = XLSX.read(buffer, { type: "buffer", cellDates: false, raw: false });
  return workbook.SheetNames.map((name) => {
    const sheet = workbook.Sheets[name];
    const rows = XLSX.utils.sheet_to_json(sheet, {
      header: 1,
      raw: false,
      defval: "",
      blankrows: false,
    }) as Array<Array<string | number | boolean | null>>;
    return {
      name,
      rows: rows.map((row) => row.map((cell) => (cell == null ? "" : String(cell)))),
    };
  });
}

async function importTabularFile(
  file: PlannedDriveFile,
): Promise<{ entries: LedgerEntry[]; unused: UnusedSource | null; error: string | null }> {
  const downloaded = await downloadDriveExcelFile(file.id, file.mimeType);
  if (!downloaded.ok) {
    return {
      entries: [],
      unused: {
        name: file.name,
        url: file.url,
        note: `Could not read this spreadsheet (${downloaded.error}). No rows were invented.`,
      },
      error: downloaded.error,
    };
  }
  const sheets = workbookFromBuffer(downloaded.buffer);
  const entries = parseWorkbookSheets(sheets, {
    sourceFile: file.name,
    sourceUrl: file.url,
    fileId: file.id,
  });
  if (entries.length === 0) {
    return {
      entries: [],
      unused: {
        name: file.name,
        url: file.url,
        note: "No mappable item rows in the real columns. Nothing was invented.",
      },
      error: null,
    };
  }
  return { entries, unused: null, error: null };
}

export function sourceFolder() {
  return {
    name: EXPENSES_DRIVE_FOLDER_NAME,
    id: EXPENSES_DRIVE_FOLDER_ID,
    url: EXPENSES_DRIVE_FOLDER_URL,
  };
}

export async function checkNewDriveFiles(root?: string): Promise<DriveSyncCheck> {
  const knownIds = knownDriveIdsFromDisk(root);
  const alreadyInLedger = alreadyImportedFileList(root);
  const base: DriveSyncCheck = {
    configured: isGoogleServiceAccountConfigured(),
    listed: false,
    error: null,
    folderUrl: EXPENSES_DRIVE_FOLDER_URL,
    knownFileCount: alreadyInLedger.length || knownIds.size,
    alreadyInLedger,
    newFiles: [],
    skipped: [],
  };
  if (!base.configured) {
    base.error = "not-configured";
    return base;
  }
  const listed = await listFolderTree(EXPENSES_DRIVE_FOLDER_ID, EXPENSES_DRIVE_FOLDER_NAME.trim());
  if (!listed.ok) {
    base.error = listed.error;
    return base;
  }
  const planned = planListedFiles(listed.files, knownIds);
  return {
    ...base,
    listed: true,
    error: null,
    newFiles: planned.filter((file) => file.action === "import"),
    skipped: planned.filter((file) => file.action === "skip-already-imported"),
  };
}

export async function syncNewDriveFiles(root?: string): Promise<DriveSyncResult> {
  const check = await checkNewDriveFiles(root);
  const snapshot = readDriveSnapshot(root);
  const snapshotEntryCount = snapshot?.entries.length ?? 0;
  const result: DriveSyncResult = {
    ...check,
    importedEntries: 0,
    importedEvidence: 0,
    unusedAdded: 0,
    snapshotEntryCount,
  };
  if (!check.listed || check.error) return result;

  const existing = readDriveImports(root) ?? emptyDriveImports(sourceFolder(), nowShanghaiIso());
  const entries: LedgerEntry[] = [];
  const evidence: EvidenceFile[] = [];
  const unused: UnusedSource[] = [];
  const skipped = [...existing.skipped];

  for (const file of check.skipped) {
    skipped.push({
      id: file.id,
      name: file.name,
      url: file.url,
      reason: "already-imported",
    });
  }

  for (const file of check.newFiles) {
    if (file.kind === "tabular") {
      const imported = await importTabularFile(file);
      entries.push(...imported.entries);
      if (imported.unused) unused.push(imported.unused);
      continue;
    }
    if (file.kind === "evidence") {
      evidence.push({
        name: file.name,
        url: file.url,
        folder: file.folderName,
        note: "listed only; no OCR",
      });
      continue;
    }
    unused.push({
      name: file.name,
      url: file.url,
      note: "Not a spreadsheet, PDF, or image. Listed only; nothing was invented.",
    });
  }

  const next: DriveImports = {
    lastSyncAt: nowShanghaiIso(),
    sourceFolder: sourceFolder(),
    readOnly: true,
    entries: mergeUniqueEntries(existing.entries, entries),
    evidence: mergeUniqueEvidence(existing.evidence, evidence),
    unusedSources: mergeUniqueUnused(existing.unusedSources, unused),
    skipped: mergeSkipped(skipped),
    notes: [
      "Drive was only listed and downloaded. Nothing in the folder was created, edited, moved, shared, or deleted.",
      "The accepted snapshot rows were not rewritten.",
    ],
  };
  writeDriveImports(next, root);
  result.importedEntries = next.entries.length - existing.entries.length;
  result.importedEvidence = next.evidence.length - existing.evidence.length;
  result.unusedAdded = next.unusedSources.length - existing.unusedSources.length;
  return result;
}

function mergeSkipped(
  rows: DriveImports["skipped"],
): DriveImports["skipped"] {
  const seen = new Set<string>();
  const out: DriveImports["skipped"] = [];
  for (const row of rows) {
    const key = `${row.id}:${row.reason}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(row);
  }
  return out;
}
