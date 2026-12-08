import { existsSync, readFileSync } from "node:fs";
import type { CurrencyTotal, DriveImports, DriveSnapshot, EvidenceFile, LedgerBoard, LedgerEntry, UnusedSource } from "@/lib/expenses/types";
import { driveImportsPath, localEntriesPath, snapshotPath } from "@/lib/expenses/paths";

function readJson<T>(path: string): T | null {
  try {
    if (!existsSync(path)) return null;
    return JSON.parse(readFileSync(path, "utf8")) as T;
  } catch {
    return null;
  }
}

function isEntry(value: unknown): value is LedgerEntry {
  return Boolean(value) && typeof value === "object" && typeof (value as LedgerEntry).id === "string";
}

/** Spend that should hit the totals. Full WeChat refunds count as 0; partial refunds use the net remaining amount. The original amount on the row is left unchanged. */
export function spendAmount(entry: LedgerEntry): number | null {
  if (entry.amount == null || !Number.isFinite(entry.amount)) return null;
  const raw = entry.statusRaw ?? "";
  if (/已全额退款|对方已退还/.test(raw)) return 0;
  const match = raw.match(/已退款\s*\([¥￥]?([0-9]+(?:\.[0-9]+)?)\)/);
  if (match) {
    const refund = Number(match[1]);
    if (!Number.isFinite(refund)) return entry.amount;
    return Math.max(0, Math.round((entry.amount - refund) * 100) / 100);
  }
  return entry.amount;
}

export function computeTotals(entries: LedgerEntry[]): {
  totals: CurrencyTotal[];
  unknownCurrencyCount: number;
  missingAmountCount: number;
} {
  const byCurrency = new Map<string, { amount: number; count: number }>();
  let unknownCurrencyCount = 0;
  let missingAmountCount = 0;
  for (const entry of entries) {
    const spend = spendAmount(entry);
    if (spend == null) {
      missingAmountCount += 1;
      continue;
    }
    const currency = entry.currency?.trim() || "";
    if (!currency) {
      unknownCurrencyCount += 1;
      continue;
    }
    const current = byCurrency.get(currency) ?? { amount: 0, count: 0 };
    current.amount = Math.round((current.amount + spend) * 100) / 100;
    current.count += 1;
    byCurrency.set(currency, current);
  }
  const totals = [...byCurrency.entries()]
    .map(([currency, value]) => ({ currency, amount: value.amount, count: value.count }))
    .sort((a, b) => a.currency.localeCompare(b.currency));
  return { totals, unknownCurrencyCount, missingAmountCount };
}

function sortEntries(entries: LedgerEntry[]): LedgerEntry[] {
  return [...entries].sort((a, b) => {
    if (a.date && b.date && a.date !== b.date) return a.date < b.date ? 1 : -1;
    if (a.date && !b.date) return -1;
    if (!a.date && b.date) return 1;
    return (a.id || "").localeCompare(b.id || "");
  });
}

function isEvidence(value: unknown): value is EvidenceFile {
  return Boolean(value) && typeof value === "object" && typeof (value as EvidenceFile).url === "string";
}

function isUnused(value: unknown): value is UnusedSource {
  return Boolean(value) && typeof value === "object" && typeof (value as UnusedSource).url === "string";
}

function uniqueByUrl<T extends { url: string; name?: string }>(rows: T[]): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const row of rows) {
    const key = `${row.url}::${row.name ?? ""}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(row);
  }
  return out;
}

export function loadExpenseLedger(root?: string): LedgerBoard {
  const snapshot = readJson<DriveSnapshot>(snapshotPath(root));
  const imported = readJson<DriveImports>(driveImportsPath(root));
  const local = readJson<unknown>(localEntriesPath(root));
  const localEntries = Array.isArray(local) ? local.filter(isEntry) : [];
  const snapshotEntries = snapshot?.entries?.filter(isEntry) ?? [];
  const importedEntries = imported?.entries?.filter(isEntry) ?? [];
  const entries = sortEntries([...snapshotEntries, ...importedEntries, ...localEntries]);
  const evidence = uniqueByUrl([
    ...(snapshot?.evidence ?? []).filter(isEvidence),
    ...(imported?.evidence ?? []).filter(isEvidence),
  ]);
  const unusedSources = uniqueByUrl([
    ...(snapshot?.unusedSources ?? []).filter(isUnused),
    ...(imported?.unusedSources ?? []).filter(isUnused),
  ]);
  const notes = [...(snapshot?.notes ?? []), ...(imported?.notes ?? [])];
  const { totals, unknownCurrencyCount, missingAmountCount } = computeTotals(entries);
  return {
    sourceAvailable: Boolean(snapshot) || Boolean(imported),
    importedAt: snapshot?.importedAt ?? null,
    sourceFolder: snapshot?.sourceFolder ?? imported?.sourceFolder ?? null,
    entries,
    evidence,
    unusedSources,
    notes,
    lastDriveSyncAt: imported?.lastSyncAt ?? null,
    totals,
    unknownCurrencyCount,
    missingAmountCount,
  };
}
