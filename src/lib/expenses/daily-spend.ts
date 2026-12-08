import type { CurrencyTotal, LedgerEntry } from "@/lib/expenses/types";
import { computeTotals } from "@/lib/expenses/read-ledger";

/**
 * Later hook for the Team office "Daily spend" tile.
 * Not wired into /dashboard/team-office in this pass (brief-v4 is a separate deliverable).
 * Returns totals for one calendar day (Asia/Shanghai date, YYYY-MM-DD), computed only
 * from rows with a known amount and currency. Missing values stay out of the totals.
 */
export function spendForDay(entries: LedgerEntry[], isoDate: string): {
  date: string;
  totals: CurrencyTotal[];
  unknownCurrencyCount: number;
  missingAmountCount: number;
  rowCount: number;
} {
  const dayRows = entries.filter((entry) => entry.date === isoDate);
  const computed = computeTotals(dayRows);
  return { date: isoDate, rowCount: dayRows.length, ...computed };
}
