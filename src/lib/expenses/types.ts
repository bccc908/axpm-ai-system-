export const UNKNOWN = "未知";

export type ExpenseType = "claim" | "expense";
export type ExpenseStatus = "submitted" | "approved" | "paid" | "rejected";
export type ExpenseSource = "drive" | "local";

export interface LedgerEntry {
  id: string;
  date: string | null;
  dateRaw: string | null;
  type: ExpenseType | null;
  amount: number | null;
  currency: string | null;
  category: string | null;
  payee: string | null;
  status: ExpenseStatus | null;
  statusRaw: string | null;
  note: string | null;
  source: ExpenseSource;
  sourceFile: string | null;
  sourceSheet: string | null;
  sourceUrl: string | null;
  evidenceUrl: string | null;
}

export interface EvidenceFile {
  name: string;
  url: string;
  folder: string;
  note: string;
}

export interface UnusedSource {
  name: string;
  url: string;
  note: string;
}

export interface DriveSnapshot {
  importedAt: string;
  sourceFolder: { name: string; id: string; url: string };
  readOnly: boolean;
  entries: LedgerEntry[];
  evidence: EvidenceFile[];
  unusedSources: UnusedSource[];
  notes: string[];
}

export interface SkippedDriveFile {
  id: string;
  name: string;
  url: string;
  reason: "already-imported" | "unreadable" | "other";
  note?: string;
}

/** Later Drive imports, kept separate from the accepted 194-row snapshot. */
export interface DriveImports {
  lastSyncAt: string;
  sourceFolder: { name: string; id: string; url: string };
  readOnly: true;
  entries: LedgerEntry[];
  evidence: EvidenceFile[];
  unusedSources: UnusedSource[];
  skipped: SkippedDriveFile[];
  notes: string[];
}

export interface CurrencyTotal {
  currency: string;
  amount: number;
  count: number;
}

export interface LedgerBoard {
  sourceAvailable: boolean;
  importedAt: string | null;
  sourceFolder: DriveSnapshot["sourceFolder"] | null;
  entries: LedgerEntry[];
  evidence: EvidenceFile[];
  unusedSources: UnusedSource[];
  notes: string[];
  lastDriveSyncAt: string | null;
  totals: CurrencyTotal[];
  unknownCurrencyCount: number;
  missingAmountCount: number;
}

export interface NewLocalEntryInput {
  date: string;
  type: ExpenseType;
  amount: number;
  currency: string;
  category: string;
  payee: string;
  status?: ExpenseStatus;
  note: string;
  driveUrl: string;
}
