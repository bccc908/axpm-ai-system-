import { describe, expect, it } from "vitest";
import { parseAmount, parseDate, parseSheetRows } from "@/lib/expenses/parse-tabular";

const meta = {
  sourceFile: "november claim",
  sourceUrl: "https://docs.google.com/spreadsheets/d/1NewSpreadsheetFileIdXXXXXXX0001/edit",
  fileId: "1NewSpreadsheetFileIdXXXXXXX0001",
};

describe("parse tabular expense sheets", () => {
  it("maps real claim columns and does not invent amounts", () => {
    const rows = [
      ["time", "subject", "RM", "status"],
      ["15-8-2026", "hotel", "131.51", "not yet pay"],
      ["16-8-2026", "flight", "", ""],
      ["", "total", "131.51", ""],
    ];
    const entries = parseSheetRows("Sheet1", rows, meta);
    expect(entries).toHaveLength(2);
    expect(entries[0].date).toBe("2026-08-15");
    expect(entries[0].amount).toBe(131.51);
    expect(entries[0].currency).toBe("MYR");
    expect(entries[0].category).toBe("hotel");
    expect(entries[0].status).toBe("submitted");
    expect(entries[0].type).toBeNull();
    expect(entries[1].amount).toBeNull();
    expect(entries[1].category).toBe("flight");
    expect(entries.some((row) => row.category === "total")).toBe(false);
  });

  it("maps trip.com-style headers and leaves unknown currency alone", () => {
    const rows = [
      ["Date", "Expense", "Total cost", "Status", "Group member", "Cost per person", "Paid by", "Notes"],
      ["24/02/2026", "flight ticket", "1,797.00", "Settled", "Kayden98 Chiew", "", "Kayden98 Chiew", ""],
    ];
    const entries = parseSheetRows("酒店和机票 march", rows, meta);
    expect(entries).toHaveLength(1);
    expect(entries[0].amount).toBe(1797);
    expect(entries[0].currency).toBeNull();
    expect(entries[0].category).toBe("flight");
    expect(entries[0].payee).toBe("Kayden98 Chiew");
    expect(entries[0].status).toBe("paid");
  });

  it("skips petty-cash funding rows and keeps invalid dates as raw text", () => {
    const rows = [
      ["date", "expenses", "rmb", "notes"],
      ["17/4/20206", "hotel", "200", ""],
      ["1/5/2026", "petty cash top-up", "10000", "rate 1.6"],
    ];
    const entries = parseSheetRows("rmb", rows, meta);
    expect(entries).toHaveLength(1);
    expect(entries[0].date).toBeNull();
    expect(entries[0].dateRaw).toBe("17/4/20206");
    expect(entries[0].amount).toBe(200);
    expect(entries[0].currency).toBe("CNY");
    expect(entries[0].note).toContain("raw date:");
  });

  it("returns no rows when headers cannot be mapped, rather than inventing them", () => {
    const rows = [
      ["foo", "bar"],
      ["a", "b"],
    ];
    expect(parseSheetRows("empty", rows, meta)).toEqual([]);
    expect(parseAmount("#N/A")).toBeNull();
    expect(parseAmount("未知")).toBeNull();
    expect(parseDate("")).toBeNull();
  });
});
