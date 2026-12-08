import { normalizeNewCategory } from "@/lib/expenses/categories";
import type { ExpenseStatus, ExpenseType, LedgerEntry } from "@/lib/expenses/types";

const STATUS_MAP: Record<string, ExpenseStatus> = {
  settled: "paid",
  pay: "paid",
  "already pay": "paid",
  outstanding: "submitted",
  "not yet pay": "submitted",
  submitted: "submitted",
  approved: "approved",
  paid: "paid",
  rejected: "rejected",
};

const DATE_HEADERS = new Set(["time", "date", "日期", "日期时间", "日期時間"]);
const TYPE_HEADERS = new Set(["type", "类型", "類型", "种类", "種類"]);
const AMOUNT_HEADERS = new Set([
  "amount",
  "price",
  "rm",
  "rmb",
  "myr",
  "cny",
  "total cost",
  "totalcost",
  "cost",
  "金额",
  "金額",
  "费用",
  "費用",
]);
const WEAK_AMOUNT_HEADERS = new Set(["total", "合计", "合計"]);
const SKIP_AMOUNT_HEADERS = new Set(["cost per person", "costperperson"]);
const CURRENCY_HEADERS = new Set(["currency", "ccy", "货币", "貨幣", "币种", "幣種"]);
const CATEGORY_HEADERS = new Set([
  "subject",
  "expense",
  "expenses",
  "title",
  "category",
  "item",
  "类别",
  "類別",
  "项目",
  "項目",
  "科目",
]);
const PAYEE_HEADERS = new Set([
  "pay by",
  "payby",
  "paid by",
  "paidby",
  "claim by",
  "claimby",
  "group member",
  "groupmember",
  "payee",
  "who",
  "vendor",
  "merchant",
  "收款",
  "对象",
  "對象",
]);
const STATUS_HEADERS = new Set(["status", "状态", "狀態"]);
const NOTE_HEADERS = new Set(["notes", "note", "remark", "remarks", "备注", "備註"]);

const TOTAL_ROW = /^(total|grand total|subtotal|合计|小计|总计|總計|合計|小計|balance|余额|餘額|sum)$/i;
const PETTY_CASH = /petty\s*cash|备用金|備用金|fund\s*top-?up|cash\s*float/i;
const NA_CELL = /^(#n\/a|#ref!|#value!|#div\/0!)$/i;

export type HeaderMap = {
  date: number | null;
  type: number | null;
  amount: number | null;
  currency: number | null;
  category: number | null;
  payee: number | null;
  status: number | null;
  note: number | null;
  amountImpliesCurrency: string | null;
};

function normHeader(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

function compactHeader(value: string): string {
  return normHeader(value).replace(/[\s_]+/g, "");
}

function headerKind(
  raw: string,
): { field: Exclude<keyof HeaderMap, "amountImpliesCurrency"> | "skip-amount"; currency?: string } | null {
  const name = normHeader(raw);
  const compact = compactHeader(raw);
  if (!name) return null;
  if (SKIP_AMOUNT_HEADERS.has(name) || SKIP_AMOUNT_HEADERS.has(compact)) return { field: "skip-amount" };
  if (DATE_HEADERS.has(name) || DATE_HEADERS.has(compact)) return { field: "date" };
  if (TYPE_HEADERS.has(name) || TYPE_HEADERS.has(compact)) return { field: "type" };
  if (CURRENCY_HEADERS.has(name) || CURRENCY_HEADERS.has(compact)) return { field: "currency" };
  if (CATEGORY_HEADERS.has(name) || CATEGORY_HEADERS.has(compact)) return { field: "category" };
  if (PAYEE_HEADERS.has(name) || PAYEE_HEADERS.has(compact)) return { field: "payee" };
  if (STATUS_HEADERS.has(name) || STATUS_HEADERS.has(compact)) return { field: "status" };
  if (NOTE_HEADERS.has(name) || NOTE_HEADERS.has(compact)) return { field: "note" };
  if (AMOUNT_HEADERS.has(name) || AMOUNT_HEADERS.has(compact) || WEAK_AMOUNT_HEADERS.has(name) || WEAK_AMOUNT_HEADERS.has(compact)) {
    let currency: string | undefined;
    if (name === "rm" || name === "myr" || compact === "rm" || compact === "myr") currency = "MYR";
    if (name === "rmb" || name === "cny" || compact === "rmb" || compact === "cny") currency = "CNY";
    return { field: "amount", currency };
  }
  return null;
}

export function mapHeaderRow(cells: string[]): HeaderMap | null {
  const map: HeaderMap = {
    date: null,
    type: null,
    amount: null,
    currency: null,
    category: null,
    payee: null,
    status: null,
    note: null,
    amountImpliesCurrency: null,
  };
  let mapped = 0;
  cells.forEach((cell, index) => {
    const kind = headerKind(cell);
    if (!kind || kind.field === "skip-amount") return;
    if (kind.field === "amount") {
      const current = cells[map.amount ?? -1] ?? "";
      const incomingIsWeak = WEAK_AMOUNT_HEADERS.has(normHeader(cell));
      const currentIsStrong = map.amount != null && AMOUNT_HEADERS.has(normHeader(current));
      if (map.amount != null && incomingIsWeak && currentIsStrong) return;
      map.amount = index;
      if (kind.currency) map.amountImpliesCurrency = kind.currency;
      mapped += 1;
      return;
    }
    if (map[kind.field] == null) {
      map[kind.field] = index;
      mapped += 1;
    }
  });
  if (mapped < 2 || (map.amount == null && map.category == null && map.date == null)) return null;
  return map;
}

export function parseAmount(raw: string | null | undefined): number | null {
  if (raw == null) return null;
  const text = String(raw).trim().replace(/,/g, "").replace(/[£$¥€]/g, "").replace(/"/g, "");
  if (!text || text === "未知" || NA_CELL.test(text)) return null;
  const value = Number(text);
  return Number.isFinite(value) ? value : null;
}

export function parseDate(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const text = String(raw).trim();
  if (!text) return null;
  if (/\d[/-]\d.+\d[/-]\d/.test(text) && (/[-–]/.test(text.slice(3)))) {
    const parts = text.split(/\s*[-–]\s*/);
    if (parts.length >= 2) return parseDate(parts[0]);
  }
  const exact = text.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (exact) {
    const day = Number(exact[1]);
    const month = Number(exact[2]);
    const year = Number(exact[3]);
    const date = new Date(Date.UTC(year, month - 1, day));
    if (date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day) {
      return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    }
    return null;
  }
  const typo = text.match(/^(\d{1,2})-?\/(\d{1,2})\/(\d{4})$/);
  if (typo) {
    const day = Number(typo[1]);
    const month = Number(typo[2]);
    const year = Number(typo[3]);
    const date = new Date(Date.UTC(year, month - 1, day));
    if (date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day) {
      return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    }
    return null;
  }
  return null;
}

export function normalizeCurrency(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const text = raw.trim().toUpperCase().replace(/\s+/g, "");
  if (!text) return null;
  if (["RM", "MYR"].includes(text)) return "MYR";
  if (["RMB", "CNY", "人民币", "人民幣"].includes(raw.trim()) || ["RMB", "CNY"].includes(text)) return "CNY";
  if (/^[A-Z]{3}$/.test(text)) return text;
  return null;
}

export function normalizeType(raw: string | null | undefined): ExpenseType | null {
  if (!raw) return null;
  const text = raw.trim().toLowerCase();
  if (["claim", "cliam", "报销", "報銷"].includes(text)) return "claim";
  if (["expense", "费用", "費用"].includes(text)) return "expense";
  return null;
}

export function normalizeStatus(raw: string | null | undefined): { status: ExpenseStatus | null; statusRaw: string | null } {
  if (!raw || !raw.trim()) return { status: null, statusRaw: null };
  const statusRaw = raw.trim();
  const key = statusRaw.toLowerCase().replace(/\s+/g, " ");
  return { status: STATUS_MAP[key] ?? null, statusRaw };
}

function clean(raw: string | null | undefined): string | null {
  if (raw == null) return null;
  const text = String(raw).trim().replace(/\s+/g, " ");
  if (!text || NA_CELL.test(text) || text === "未知") return null;
  return text;
}

function cell(row: string[], index: number | null): string | null {
  if (index == null || index < 0 || index >= row.length) return null;
  return clean(row[index]);
}

function isTotalOrFundingRow(category: string | null, note: string | null): boolean {
  const text = `${category ?? ""} ${note ?? ""}`.trim();
  if (category && TOTAL_ROW.test(category)) return true;
  if (PETTY_CASH.test(text)) return true;
  return false;
}

function slug(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "x";
}

export type ParseTabularMeta = {
  sourceFile: string;
  sourceUrl: string;
  fileId: string;
};

export function findHeaderRow(rows: string[][]): { index: number; map: HeaderMap } | null {
  const limit = Math.min(rows.length, 12);
  let best: { index: number; map: HeaderMap; score: number } | null = null;
  for (let index = 0; index < limit; index += 1) {
    const map = mapHeaderRow(rows[index] ?? []);
    if (!map) continue;
    const score =
      Number(map.amount != null) * 3 +
      Number(map.category != null) * 2 +
      Number(map.date != null) +
      Number(map.currency != null) +
      Number(map.payee != null);
    if (!best || score > best.score) best = { index, map, score };
  }
  return best ? { index: best.index, map: best.map } : null;
}

export function parseSheetRows(sheetName: string, rows: string[][], meta: ParseTabularMeta): LedgerEntry[] {
  const header = findHeaderRow(rows);
  if (!header) return [];
  const entries: LedgerEntry[] = [];
  for (let rowIndex = header.index + 1; rowIndex < rows.length; rowIndex += 1) {
    const row = rows[rowIndex] ?? [];
    const dateRaw = cell(row, header.map.date);
    const category = cell(row, header.map.category);
    const amountRaw = cell(row, header.map.amount);
    const payee = cell(row, header.map.payee);
    const note = cell(row, header.map.note);
    if (!dateRaw && !category && !amountRaw && !payee && !note) continue;
    if (isTotalOrFundingRow(category, note)) continue;
    if (!category && parseAmount(amountRaw) == null && !dateRaw) continue;
    const date = parseDate(dateRaw);
    const { status, statusRaw } = normalizeStatus(cell(row, header.map.status));
    const currency =
      normalizeCurrency(cell(row, header.map.currency)) ?? header.map.amountImpliesCurrency;
    const type = normalizeType(cell(row, header.map.type));
    const notes = [note, dateRaw && !date ? `raw date: ${dateRaw}` : null].filter(Boolean) as string[];
    entries.push({
      id: `drive-imp-${slug(meta.fileId)}-${slug(sheetName)}-${rowIndex}`,
      date,
      dateRaw,
      type,
      amount: parseAmount(amountRaw),
      currency,
      category: normalizeNewCategory(category),
      payee,
      status,
      statusRaw,
      note: notes.length ? notes.join("; ") : null,
      source: "drive",
      sourceFile: meta.sourceFile,
      sourceSheet: sheetName,
      sourceUrl: meta.sourceUrl,
      evidenceUrl: null,
    });
  }
  return entries;
}

export function parseWorkbookSheets(
  sheets: Array<{ name: string; rows: string[][] }>,
  meta: ParseTabularMeta,
): LedgerEntry[] {
  const entries: LedgerEntry[] = [];
  for (const sheet of sheets) {
    entries.push(...parseSheetRows(sheet.name, sheet.rows, meta));
  }
  return entries;
}
