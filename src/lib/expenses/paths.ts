import { join } from "node:path";

/** Local snapshot directory. Override with EXPENSES_DIR; default is the gitignored data/expenses folder. */
export function expensesDir(root = process.env.EXPENSES_DIR?.trim() || ""): string {
  if (root) return root;
  return join(process.cwd(), "data", "expenses");
}

export function snapshotPath(root?: string): string {
  return join(expensesDir(root), "drive-snapshot.json");
}

export function localEntriesPath(root?: string): string {
  return join(expensesDir(root), "local-entries.json");
}

/** New Drive imports after the accepted snapshot. Never used to rewrite drive-snapshot.json. */
export function driveImportsPath(root?: string): string {
  return join(expensesDir(root), "drive-imports.json");
}
