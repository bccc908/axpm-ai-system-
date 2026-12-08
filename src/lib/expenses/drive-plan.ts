import type { DriveChild } from "@/lib/integrations/google-drive";
import { collectKnownDriveIds, driveFileUrl, extractDriveFileId } from "@/lib/expenses/drive-ids";
import { readDriveImports, readDriveSnapshot } from "@/lib/expenses/drive-store";
import { loadExpenseLedger } from "@/lib/expenses/read-ledger";

export type ListedDriveFile = DriveChild & { folderName: string };

export type DriveFileKind = "tabular" | "evidence" | "other";

export type PlannedDriveFile = {
  id: string;
  name: string;
  mimeType: string;
  url: string;
  folderName: string;
  kind: DriveFileKind;
  action: "import" | "skip-already-imported";
};

const TABULAR_MIME = new Set([
  "application/vnd.google-apps.spreadsheet",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-excel",
  "text/csv",
  "text/tab-separated-values",
]);
const EVIDENCE_MIME = new Set([
  "application/pdf",
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/gif",
  "image/webp",
  "image/heic",
  "image/heif",
  "image/tiff",
]);

export function classifyDriveKind(mimeType: string, name: string): DriveFileKind {
  if (TABULAR_MIME.has(mimeType)) return "tabular";
  if (EVIDENCE_MIME.has(mimeType)) return "evidence";
  const lower = name.toLowerCase();
  if (lower.endsWith(".csv") || lower.endsWith(".xlsx") || lower.endsWith(".xls")) return "tabular";
  if (lower.endsWith(".pdf") || /\.(jpe?g|png|gif|webp|heic|heif|tiff?)$/i.test(lower)) return "evidence";
  return "other";
}

export function knownDriveIdsFromDisk(root?: string): Set<string> {
  const snapshot = readDriveSnapshot(root);
  const imported = readDriveImports(root);
  const board = loadExpenseLedger(root);
  return collectKnownDriveIds({
    entries: [...(snapshot?.entries ?? []), ...(imported?.entries ?? []), ...board.entries],
    evidence: [...(snapshot?.evidence ?? []), ...(imported?.evidence ?? []), ...board.evidence],
    unusedSources: [
      ...(snapshot?.unusedSources ?? []),
      ...(imported?.unusedSources ?? []),
      ...board.unusedSources,
    ],
  });
}

export function planListedFiles(files: ListedDriveFile[], knownIds: Set<string>): PlannedDriveFile[] {
  return files
    .filter((file) => !file.isFolder)
    .map((file) => {
      const url = file.webViewLink || driveFileUrl(file.id, file.mimeType);
      const id = extractDriveFileId(url) ?? file.id;
      const already = knownIds.has(id) || knownIds.has(file.id);
      return {
        id,
        name: file.name,
        mimeType: file.mimeType,
        url,
        folderName: file.folderName,
        kind: classifyDriveKind(file.mimeType, file.name),
        action: already ? ("skip-already-imported" as const) : ("import" as const),
      };
    });
}


export type AlreadyImportedFile = { id: string; name: string; url: string };

export function alreadyImportedFileList(root?: string): AlreadyImportedFile[] {
  const snapshot = readDriveSnapshot(root);
  const imported = readDriveImports(root);
  const rows: AlreadyImportedFile[] = [];
  const seen = new Set<string>();
  const add = (url: string | null | undefined, name: string | null | undefined) => {
    const id = extractDriveFileId(url);
    if (!id || seen.has(id)) return;
    seen.add(id);
    rows.push({ id, name: name?.trim() || id, url: url || "" });
  };
  for (const entry of [...(snapshot?.entries ?? []), ...(imported?.entries ?? [])]) {
    add(entry.sourceUrl, entry.sourceFile);
    add(entry.evidenceUrl, entry.sourceFile);
  }
  for (const file of [...(snapshot?.evidence ?? []), ...(imported?.evidence ?? [])]) {
    add(file.url, file.name);
  }
  for (const file of [...(snapshot?.unusedSources ?? []), ...(imported?.unusedSources ?? [])]) {
    add(file.url, file.name);
  }
  return rows;
}
