import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { computeTotals, loadExpenseLedger, spendAmount } from "@/lib/expenses/read-ledger";
import { spendForDay } from "@/lib/expenses/daily-spend";
import type { DriveSnapshot, LedgerEntry } from "@/lib/expenses/types";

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

describe("expense ledger totals", () => {
  it("totals only within the same known currency and does not mix 未知 currency rows", () => {
    const rows = [
      entry({ id: "a", amount: 10, currency: "MYR" }),
      entry({ id: "b", amount: 5, currency: "MYR" }),
      entry({ id: "c", amount: 100, currency: "CNY" }),
      entry({ id: "d", amount: 999, currency: null }),
      entry({ id: "e", amount: null, currency: "MYR" }),
    ];
    const result = computeTotals(rows);
    expect(result.totals).toEqual([
      { currency: "CNY", amount: 100, count: 1 },
      { currency: "MYR", amount: 15, count: 2 },
    ]);
    expect(result.unknownCurrencyCount).toBe(1);
    expect(result.missingAmountCount).toBe(1);
  });

  it("does not use a missing snapshot as invented rows", () => {
    const dir = mkdtempSync(join(tmpdir(), "expenses-missing-"));
    const board = loadExpenseLedger(dir);
    expect(board.sourceAvailable).toBe(false);
    expect(board.entries).toEqual([]);
    expect(board.totals).toEqual([]);
  });

  it("merges local entries onto a Drive snapshot without inventing amounts", () => {
    const dir = mkdtempSync(join(tmpdir(), "expenses-merge-"));
    const snapshot: DriveSnapshot = {
      importedAt: "2026-11-25T11:07:00+08:00",
      sourceFolder: { name: "trip.com china ", id: "x", url: "https://example.com" },
      readOnly: true,
      entries: [entry({ id: "drive-1", amount: 20, currency: "MYR" })],
      evidence: [],
      unusedSources: [],
      notes: [],
    };
    writeFileSync(join(dir, "drive-snapshot.json"), JSON.stringify(snapshot));
    writeFileSync(
      join(dir, "local-entries.json"),
      JSON.stringify([entry({ id: "local-1", source: "local", amount: 3, currency: "MYR" })]),
    );
    const board = loadExpenseLedger(dir);
    expect(board.sourceAvailable).toBe(true);
    expect(board.entries.map((row) => row.id).sort()).toEqual(["drive-1", "local-1"]);
    expect(board.totals).toEqual([{ currency: "MYR", amount: 23, count: 2 }]);
  });
});


describe("WeChat refund spend totals", () => {
  it("keeps the original amount on the row but does not count full or partial refunds twice as spend", () => {
    const rows = [
      entry({ id: "ok", amount: 100, currency: "CNY", statusRaw: "支付成功" }),
      entry({ id: "full", amount: 49.9, currency: "CNY", statusRaw: "已全额退款" }),
      entry({ id: "returned", amount: 520, currency: "CNY", statusRaw: "对方已退还" }),
      entry({ id: "partial", amount: 276.5, currency: "CNY", statusRaw: "已退款(¥28.50)" }),
    ];
    expect(spendAmount(rows[0])).toBe(100);
    expect(spendAmount(rows[1])).toBe(0);
    expect(spendAmount(rows[2])).toBe(0);
    expect(spendAmount(rows[3])).toBe(248);
    expect(rows[3].amount).toBe(276.5);
    const result = computeTotals(rows);
    expect(result.totals).toEqual([{ currency: "CNY", amount: 348, count: 4 }]);
  });

  it("merges drive-imports.json onto the snapshot without rewriting snapshot rows", () => {
    const dir = mkdtempSync(join(tmpdir(), "expenses-wechat-imp-"));
    const snapshot: DriveSnapshot = {
      importedAt: "2026-11-25T16:28:00+08:00",
      sourceFolder: { name: "trip.com china ", id: "x", url: "https://example.com" },
      readOnly: true,
      entries: [entry({ id: "drive-1", amount: 20, currency: "MYR" })],
      evidence: [],
      unusedSources: [],
      notes: [],
    };
    writeFileSync(join(dir, "drive-snapshot.json"), JSON.stringify(snapshot));
    writeFileSync(
      join(dir, "drive-imports.json"),
      JSON.stringify({
        lastSyncAt: "2026-11-25T17:25:00+08:00",
        sourceFolder: snapshot.sourceFolder,
        readOnly: true,
        entries: [entry({ id: "drive-imp-10yue-1", amount: 276.5, currency: "CNY", statusRaw: "已退款(¥28.50)" })],
        evidence: [],
        unusedSources: [],
        skipped: [],
        notes: [],
      }),
    );
    const board = loadExpenseLedger(dir);
    expect(board.entries.map((row) => row.id).sort()).toEqual(["drive-1", "drive-imp-10yue-1"]);
    expect(board.totals).toEqual([
      { currency: "CNY", amount: 248, count: 1 },
      { currency: "MYR", amount: 20, count: 1 },
    ]);
    expect(JSON.parse(readFileSync(join(dir, "drive-snapshot.json"), "utf8")).entries).toHaveLength(1);
  });
});

describe("spendForDay (future Team office hook, unused there)", () => {
  it("only includes rows for that calendar day", () => {
    const rows = [
      entry({ id: "a", date: "2026-06-15", amount: 10, currency: "MYR" }),
      entry({ id: "b", date: "2026-06-16", amount: 8, currency: "MYR" }),
      entry({ id: "c", date: null, amount: 99, currency: "MYR" }),
    ];
    const result = spendForDay(rows, "2026-06-15");
    expect(result.rowCount).toBe(1);
    expect(result.totals).toEqual([{ currency: "MYR", amount: 10, count: 1 }]);
  });
});

describe("addLocalExpense and removeLocalExpense", () => {
  it("saves a Drive file link on a local row and leaves the snapshot alone", async () => {
    const { mkdirSync, readFileSync, existsSync } = await import("node:fs");
    const { addLocalExpense, removeLocalExpense } = await import("@/lib/expenses/local-store");
    const dir = mkdtempSync(join(tmpdir(), "expenses-local-add-"));
    mkdirSync(dir, { recursive: true });
    const snapshot: DriveSnapshot = {
      importedAt: "2026-11-25T11:07:00+08:00",
      sourceFolder: { name: "trip.com china ", id: "x", url: "https://example.com" },
      readOnly: true,
      entries: [entry({ id: "drive-1", amount: 20, currency: "MYR" })],
      evidence: [],
      unusedSources: [],
      notes: [],
    };
    writeFileSync(join(dir, "drive-snapshot.json"), JSON.stringify(snapshot));
    const added = addLocalExpense(
      {
        date: "2026-11-25",
        type: "expense",
        amount: 1,
        currency: "myr",
        category: "Test",
        payee: "Form proof",
        note: "remove before handover",
        driveUrl: "https://drive.google.com/drive/folders/1F2we2_AhI9qjRm-6vyJ2xYaFqH492_zy",
      },
      dir,
    );
    expect(added.source).toBe("local");
    expect(added.currency).toBe("MYR");
    expect(added.status).toBe("submitted");
    expect(added.evidenceUrl).toBe(
      "https://drive.google.com/drive/folders/1F2we2_AhI9qjRm-6vyJ2xYaFqH492_zy",
    );
    const board = loadExpenseLedger(dir);
    expect(board.entries.map((row) => row.id).sort()).toEqual(["drive-1", added.id]);
    expect(board.totals).toEqual([{ currency: "MYR", amount: 21, count: 2 }]);
    expect(JSON.parse(readFileSync(join(dir, "drive-snapshot.json"), "utf8")).entries).toHaveLength(1);
    expect(removeLocalExpense("drive-1", dir)).toBe(false);
    expect(removeLocalExpense(added.id, dir)).toBe(true);
    const after = loadExpenseLedger(dir);
    expect(after.entries.map((row) => row.id)).toEqual(["drive-1"]);
    expect(after.totals).toEqual([{ currency: "MYR", amount: 20, count: 1 }]);
    expect(JSON.parse(readFileSync(join(dir, "local-entries.json"), "utf8"))).toEqual([]);
    expect(existsSync(join(dir, "drive-snapshot.json"))).toBe(true);
  });

  it("rejects a non-https Drive link and does not write a row", async () => {
    const { addLocalExpense } = await import("@/lib/expenses/local-store");
    const { existsSync, readFileSync } = await import("node:fs");
    const dir = mkdtempSync(join(tmpdir(), "expenses-bad-url-"));
    const snapshot: DriveSnapshot = {
      importedAt: "2026-11-25T11:07:00+08:00",
      sourceFolder: { name: "trip.com china ", id: "x", url: "https://example.com" },
      readOnly: true,
      entries: [entry({ id: "drive-1", amount: 20, currency: "MYR" })],
      evidence: [],
      unusedSources: [],
      notes: [],
    };
    writeFileSync(join(dir, "drive-snapshot.json"), JSON.stringify(snapshot));
    expect(() =>
      addLocalExpense(
        {
          date: "2026-11-25",
          type: "expense",
          amount: 1,
          currency: "MYR",
          category: "Test",
          payee: "",
          note: "",
          driveUrl: "not-a-url",
        },
        dir,
      ),
    ).toThrow("invalid-drive-url");
    expect(existsSync(join(dir, "local-entries.json"))).toBe(false);
    expect(JSON.parse(readFileSync(join(dir, "drive-snapshot.json"), "utf8")).entries).toHaveLength(1);
  });
});
