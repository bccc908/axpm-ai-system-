"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/auth/api-session";
import { roleCanAccessModule } from "@/lib/auth/permissions";
import { addLocalExpense } from "@/lib/expenses/local-store";
import { checkNewDriveFiles, syncNewDriveFiles, type DriveSyncCheck, type DriveSyncResult } from "@/lib/expenses/drive-sync";
import type { ExpenseType } from "@/lib/expenses/types";

const TYPES: ExpenseType[] = ["claim", "expense"];

export async function createLocalExpense(
  formData: FormData,
): Promise<{ ok: true } | { ok: false; error: "incomplete" | "invalid-drive-url" }> {
  const ctx = await getServerSession();
  if (!ctx || !roleCanAccessModule(ctx.user.role, "expenses")) {
    redirect("/dashboard");
  }

  const type = String(formData.get("type") ?? "");
  const amount = Number(String(formData.get("amount") ?? "").replace(/,/g, ""));
  if (!TYPES.includes(type as ExpenseType)) {
    return { ok: false, error: "incomplete" };
  }

  try {
    addLocalExpense({
      date: String(formData.get("date") ?? ""),
      type: type as ExpenseType,
      amount,
      currency: String(formData.get("currency") ?? ""),
      category: String(formData.get("category") ?? ""),
      payee: String(formData.get("payee") ?? ""),
      note: String(formData.get("note") ?? ""),
      driveUrl: String(formData.get("driveUrl") ?? ""),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "incomplete";
    if (message === "invalid-drive-url") return { ok: false, error: "invalid-drive-url" };
    return { ok: false, error: "incomplete" };
  }

  revalidatePath("/dashboard/expenses");
  return { ok: true };
}


export async function checkNewDriveFilesAction(): Promise<DriveSyncCheck> {
  const ctx = await getServerSession();
  if (!ctx || !roleCanAccessModule(ctx.user.role, "expenses")) {
    return {
      configured: false,
      listed: false,
      error: "unauthorized",
      folderUrl: "https://drive.google.com/drive/folders/1F2we2_AhI9qjRm-6vyJ2xYaFqH492_zy",
      knownFileCount: 0,
      alreadyInLedger: [],
      newFiles: [],
      skipped: [],
    };
  }
  return checkNewDriveFiles();
}

export async function syncNewDriveFilesAction(): Promise<DriveSyncResult> {
  const ctx = await getServerSession();
  if (!ctx || !roleCanAccessModule(ctx.user.role, "expenses")) {
    return {
      configured: false,
      listed: false,
      error: "unauthorized",
      folderUrl: "https://drive.google.com/drive/folders/1F2we2_AhI9qjRm-6vyJ2xYaFqH492_zy",
      knownFileCount: 0,
      alreadyInLedger: [],
      newFiles: [],
      skipped: [],
      importedEntries: 0,
      importedEvidence: 0,
      unusedAdded: 0,
      snapshotEntryCount: 0,
    };
  }
  const result = await syncNewDriveFiles();
  revalidatePath("/dashboard/expenses");
  return result;
}
