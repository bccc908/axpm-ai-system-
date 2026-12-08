import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { localEntriesPath } from "@/lib/expenses/paths";
import type { LedgerEntry, NewLocalEntryInput } from "@/lib/expenses/types";
import { loadExpenseLedger } from "@/lib/expenses/read-ledger";

function readLocal(root?: string): LedgerEntry[] {
  const board = loadExpenseLedger(root);
  return board.entries.filter((entry) => entry.source === "local");
}

function normalizeDriveUrl(value: string): string | null {
  const url = value.trim();
  if (!url) return null;
  if (!/^https:\/\//i.test(url)) {
    throw new Error("invalid-drive-url");
  }
  return url;
}

export function addLocalExpense(input: NewLocalEntryInput, root?: string): LedgerEntry {
  const date = input.date.trim();
  const currency = input.currency.trim().toUpperCase();
  const category = input.category.trim();
  const payee = input.payee.trim();
  const note = input.note.trim();
  const status = input.status ?? "submitted";
  const evidenceUrl = normalizeDriveUrl(input.driveUrl);
  if (!date || !input.type || !Number.isFinite(input.amount) || input.amount < 0 || !currency || !category) {
    throw new Error("incomplete");
  }
  const entry: LedgerEntry = {
    id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    date,
    dateRaw: date,
    type: input.type,
    amount: input.amount,
    currency,
    category,
    payee: payee || null,
    status,
    statusRaw: status,
    note: note || null,
    source: "local",
    sourceFile: "local-entries.json",
    sourceSheet: null,
    sourceUrl: null,
    evidenceUrl,
  };
  const existing = readLocal(root);
  const path = localEntriesPath(root);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify([...existing, entry], null, 2)}\n`, "utf8");
  return entry;
}

/** Removes a local-only row. Drive snapshot rows are never changed. */
export function removeLocalExpense(id: string, root?: string): boolean {
  if (!id.startsWith("local-")) return false;
  const existing = readLocal(root);
  const next = existing.filter((entry) => entry.id !== id);
  if (next.length === existing.length) return false;
  const path = localEntriesPath(root);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(next, null, 2)}\n`, "utf8");
  return true;
}
