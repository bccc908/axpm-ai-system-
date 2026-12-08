import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { collectKnownDriveIds, extractDriveFileId } from "@/lib/expenses/drive-ids";
import { knownDriveIdsFromDisk, planListedFiles, type ListedDriveFile } from "@/lib/expenses/drive-plan";
import { loadExpenseLedger } from "@/lib/expenses/read-ledger";
import type { DriveImports, DriveSnapshot, LedgerEntry } from "@/lib/expenses/types";

function entry(partial: Partial<LedgerEntry> & Pick<LedgerEntry, "id">): LedgerEntry {
  return {
    date: "2026-06-15",
    dateRaw: "15/6/2026",
    type: "claim",
    amount: 10,
    currency: "MYR",
    category: "hotel",
    payee: null,
    status: "paid",
    statusRaw: "already pay",
    note: null,
    source: "drive",
    sourceFile: "test",
    sourceSheet: "test",
    sourceUrl: null,
    evidenceUrl: null,
    ...partial,
  };
}

const KNOWN_SHEET = "1su8WTikbR-B_bjtOPNoex4Na0xjZeEENcpDjx4D3fRY";
const KNOWN_PDF = "1NJmvONwJORhJg9VtVDIU6MgUtEb1zwCr";
const NEW_SHEET = "1NewSpreadsheetFileIdXXXXXXX0001";
const NEW_PDF = "1NewPdfEvidenceFileIdXXXXXXX0002";

function listed(
  partial: Partial<ListedDriveFile> & Pick<ListedDriveFile, "id" | "name" | "mimeType">,
): ListedDriveFile {
  return {
    modifiedTime: null,
    size: null,
    webViewLink: null,
    isFolder: false,
    folderName: "trip.com china",
    ...partial,
  };
}

describe("drive file id dedupe", () => {
  it("extracts ids from spreadsheet, file, and query links", () => {
    expect(extractDriveFileId(`https://docs.google.com/spreadsheets/d/${KNOWN_SHEET}/edit`)).toBe(KNOWN_SHEET);
    expect(extractDriveFileId(`https://drive.google.com/file/d/${KNOWN_PDF}/view`)).toBe(KNOWN_PDF);
    expect(extractDriveFileId(`https://drive.google.com/open?id=${KNOWN_PDF}`)).toBe(KNOWN_PDF);
    expect(extractDriveFileId(KNOWN_SHEET)).toBe(KNOWN_SHEET);
  });

  it("skips already-imported files by id or link and keeps only new files", () => {
    const known = collectKnownDriveIds({
      entries: [entry({ id: "drive-1", sourceUrl: `https://docs.google.com/spreadsheets/d/${KNOWN_SHEET}/edit` })],
      evidence: [{ url: `https://drive.google.com/file/d/${KNOWN_PDF}/view` }],
      unusedSources: [],
    });
    const planned = planListedFiles(
      [
        listed({
          id: KNOWN_SHEET,
          name: "trip.com",
          mimeType: "application/vnd.google-apps.spreadsheet",
          webViewLink: `https://docs.google.com/spreadsheets/d/${KNOWN_SHEET}/edit`,
        }),
        listed({
          id: KNOWN_PDF,
          name: "電子收據.pdf",
          mimeType: "application/pdf",
          webViewLink: `https://drive.google.com/file/d/${KNOWN_PDF}/view`,
        }),
        listed({
          id: NEW_SHEET,
          name: "november claim",
          mimeType: "application/vnd.google-apps.spreadsheet",
          webViewLink: `https://docs.google.com/spreadsheets/d/${NEW_SHEET}/edit`,
        }),
        listed({
          id: NEW_PDF,
          name: "new-receipt.pdf",
          mimeType: "application/pdf",
          webViewLink: `https://drive.google.com/file/d/${NEW_PDF}/view`,
        }),
      ],
      known,
    );
    expect(planned.filter((file) => file.action === "skip-already-imported").map((file) => file.id).sort()).toEqual(
      [KNOWN_PDF, KNOWN_SHEET].sort(),
    );
    const incoming = planned.filter((file) => file.action === "import");
    expect(incoming.map((file) => file.id).sort()).toEqual([NEW_PDF, NEW_SHEET].sort());
    expect(incoming.find((file) => file.id === NEW_SHEET)?.kind).toBe("tabular");
    expect(incoming.find((file) => file.id === NEW_PDF)?.kind).toBe("evidence");
  });

  it("does not treat the accepted snapshot rows as new imports when merging a later file", () => {
    const dir = mkdtempSync(join(tmpdir(), "expenses-sync-"));
    const snapshot: DriveSnapshot = {
      importedAt: "2026-11-25T11:07:00+08:00",
      sourceFolder: {
        name: "trip.com china ",
        id: "1F2we2_AhI9qjRm-6vyJ2xYaFqH492_zy",
        url: "https://drive.google.com/drive/folders/1F2we2_AhI9qjRm-6vyJ2xYaFqH492_zy",
      },
      readOnly: true,
      entries: [
        entry({
          id: "drive-keep-1",
          amount: 20,
          currency: "MYR",
          sourceUrl: `https://docs.google.com/spreadsheets/d/${KNOWN_SHEET}/edit`,
        }),
      ],
      evidence: [{ name: "電子收據.pdf", url: `https://drive.google.com/file/d/${KNOWN_PDF}/view`, folder: "root", note: "listed only; no OCR" }],
      unusedSources: [],
      notes: ["accepted snapshot"],
    };
    writeFileSync(join(dir, "drive-snapshot.json"), JSON.stringify(snapshot, null, 2));
    const before = readFileSync(join(dir, "drive-snapshot.json"), "utf8");
    const imports: DriveImports = {
      lastSyncAt: "2026-11-25T16:00:00+08:00",
      sourceFolder: snapshot.sourceFolder,
      readOnly: true,
      entries: [entry({ id: "drive-imp-new-1", amount: 8, currency: "MYR", sourceUrl: `https://docs.google.com/spreadsheets/d/${NEW_SHEET}/edit` })],
      evidence: [],
      unusedSources: [],
      skipped: [{ id: KNOWN_SHEET, name: "trip.com", url: `https://docs.google.com/spreadsheets/d/${KNOWN_SHEET}/edit`, reason: "already-imported" }],
      notes: ["new imports only"],
    };
    writeFileSync(join(dir, "drive-imports.json"), JSON.stringify(imports, null, 2));
    writeFileSync(join(dir, "local-entries.json"), "[]\n");

    const known = knownDriveIdsFromDisk(dir);
    expect(known.has(KNOWN_SHEET)).toBe(true);
    expect(known.has(KNOWN_PDF)).toBe(true);
    expect(known.has(NEW_SHEET)).toBe(true);

    const board = loadExpenseLedger(dir);
    expect(board.entries.map((row) => row.id).sort()).toEqual(["drive-imp-new-1", "drive-keep-1"]);
    expect(board.entries).toHaveLength(2);
    expect(board.lastDriveSyncAt).toBe("2026-11-25T16:00:00+08:00");
    expect(readFileSync(join(dir, "drive-snapshot.json"), "utf8")).toBe(before);
  });
});
