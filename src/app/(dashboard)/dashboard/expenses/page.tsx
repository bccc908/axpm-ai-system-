import { redirect } from "next/navigation";
import { ExpensesLedger } from "@/components/expenses/expenses-ledger";
import { getServerSession } from "@/lib/auth/api-session";
import { roleCanAccessModule } from "@/lib/auth/permissions";
import { loadExpenseLedger } from "@/lib/expenses/read-ledger";

export const metadata = {
  title: "AXPM // EXPENSES",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

/** Owner/admin expense and reimbursement ledger. Drive snapshot is read-only. */
export default async function ExpensesPage() {
  const ctx = await getServerSession();
  if (!ctx || !roleCanAccessModule(ctx.user.role, "expenses")) {
    redirect("/dashboard");
  }

  const board = loadExpenseLedger();
  return <ExpensesLedger board={board} />;
}
