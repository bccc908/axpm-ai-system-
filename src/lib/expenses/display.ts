import type { LedgerEntry } from "@/lib/expenses/types";

export const UNKNOWN = "未知";

export function displayDate(entry: LedgerEntry): string {
  return entry.date || UNKNOWN;
}

export function displayType(entry: LedgerEntry): string {
  return entry.type || UNKNOWN;
}

export function displayAmount(entry: LedgerEntry): string {
  if (entry.amount == null || !Number.isFinite(entry.amount)) return UNKNOWN;
  return entry.amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function displayCurrency(entry: LedgerEntry): string {
  return entry.currency?.trim() || UNKNOWN;
}

export function displayStatus(entry: LedgerEntry): string {
  return entry.status || UNKNOWN;
}

export function displayText(value: string | null | undefined): string {
  const text = value?.trim();
  return text ? text : UNKNOWN;
}
