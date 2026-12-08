"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useFormStatus } from "react-dom";
import { useLocale } from "@/components/providers/locale-provider";
import { checkNewDriveFilesAction, createLocalExpense, syncNewDriveFilesAction } from "@/app/(dashboard)/dashboard/expenses/actions";
import {
  UNKNOWN,
  displayAmount,
  displayCurrency,
  displayDate,
  displayText,
} from "@/lib/expenses/display";
import { CATEGORY_OTHER, CLEAN_CATEGORIES } from "@/lib/expenses/categories";
import type { ExpenseStatus, ExpenseType, LedgerBoard, LedgerEntry } from "@/lib/expenses/types";
import { cn } from "@/lib/utils";

type TypeFilter = "all" | ExpenseType | "unknown";
type StatusFilter = "all" | ExpenseStatus | "unknown";

type SyncFile = { id: string; name: string; kind?: string };
type SyncState = {
  configured: boolean;
  listed: boolean;
  error: string | null;
  knownFileCount: number;
  alreadyInLedger: SyncFile[];
  newFiles: SyncFile[];
  skipped: SyncFile[];
  importedEntries?: number;
  importedEvidence?: number;
};

function formatImportedAt(value: string | null, zoneLabel: string): string {
  if (!value) return UNKNOWN;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Shanghai",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? "";
  return `${Number(get("day"))} ${get("month")} ${get("year")}, ${get("hour")}:${get("minute")} ${get("dayPeriod")?.toUpperCase() ?? ""} ${zoneLabel}`.replace(
    /\s+/g,
    " ",
  );
}

function formatTotal(amount: number): string {
  return amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function statusClass(status: ExpenseStatus | null): string {
  if (status === "paid") return "text-teal-300";
  if (status === "approved") return "text-sky-300";
  if (status === "submitted") return "text-amber-300";
  if (status === "rejected") return "text-red-400";
  return "text-muted";
}


function todayInShanghai(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Shanghai" }).format(new Date());
}

function SubmitButton({ label, pendingLabel }: { label: string; pendingLabel: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="rounded-lg bg-[#ff6a32] px-4 py-2 text-sm font-medium text-white hover:bg-[#ff814f] disabled:opacity-60"
    >
      {pending ? pendingLabel : label}
    </button>
  );
}

export function ExpensesLedger({ board }: { board: LedgerBoard }) {
  const { t } = useLocale();
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [query, setQuery] = useState("");
  const [formError, setFormError] = useState<"incomplete" | "invalid-drive-url" | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const router = useRouter();
  const [sync, setSync] = useState<SyncState | null>(null);
  const [syncPhase, setSyncPhase] = useState<"idle" | "checking" | "syncing">("checking");
  const [didSync, setDidSync] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setSyncPhase("checking");
    void checkNewDriveFilesAction()
      .then((result) => {
        if (cancelled) return;
        setSync(result);
      })
      .catch(() => {
        if (cancelled) return;
        setSync({
          configured: false,
          listed: false,
          error: "error",
          knownFileCount: 0,
          alreadyInLedger: [],
          newFiles: [],
          skipped: [],
        });
      })
      .finally(() => {
        if (!cancelled) setSyncPhase("idle");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const onSync = async () => {
    setSyncPhase("syncing");
    try {
      const result = await syncNewDriveFilesAction();
      setSync(result);
      setDidSync(true);
      if (result.listed && !result.error) router.refresh();
    } catch {
      setSync((current) => ({
        configured: current?.configured ?? false,
        listed: false,
        error: "error",
        knownFileCount: current?.knownFileCount ?? 0,
        alreadyInLedger: current?.alreadyInLedger ?? [],
        newFiles: current?.newFiles ?? [],
        skipped: current?.skipped ?? [],
      }));
    } finally {
      setSyncPhase("idle");
    }
  };

  const typeLabel = (type: ExpenseType | null) => {
    if (type === "claim") return t("expenses.typeClaim");
    if (type === "expense") return t("expenses.typeExpense");
    return UNKNOWN;
  };

  const statusLabel = (status: ExpenseStatus | null, raw: string | null) => {
    if (status === "submitted") return t("expenses.statusSubmitted");
    if (status === "approved") return t("expenses.statusApproved");
    if (status === "paid") return t("expenses.statusPaid");
    if (status === "rejected") return t("expenses.statusRejected");
    return raw?.trim() || UNKNOWN;
  };

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return board.entries.filter((entry) => {
      if (typeFilter === "unknown" && entry.type) return false;
      if (typeFilter !== "all" && typeFilter !== "unknown" && entry.type !== typeFilter) return false;
      if (statusFilter === "unknown" && entry.status) return false;
      if (statusFilter !== "all" && statusFilter !== "unknown" && entry.status !== statusFilter) return false;
      if (!q) return true;
      const hay = [
        entry.date,
        entry.dateRaw,
        entry.category,
        entry.payee,
        entry.note,
        entry.currency,
        entry.sourceFile,
        entry.sourceSheet,
        entry.statusRaw,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [board.entries, typeFilter, statusFilter, query]);

  const skippedFiles = sync?.skipped.length ? sync.skipped : sync?.alreadyInLedger;

  return (
    <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-6 px-4 py-6 text-sm text-zinc-200">
      <header className="flex flex-col gap-2">
        <p className="text-xs uppercase tracking-[0.18em] text-[#089fac]">{t("expenses.kicker")}</p>
        <h1 className="text-2xl font-semibold text-white">{t("expenses.title")}</h1>
        <p className="max-w-3xl text-zinc-400">{t("expenses.subtitle")}</p>
        <p className="text-xs text-zinc-500">
          {board.sourceAvailable && board.sourceFolder ? (
            <>
              {t("expenses.sourceLabel")}:{" "}
              <a className="text-[#ff6a32] underline-offset-2 hover:underline" href={board.sourceFolder.url} target="_blank" rel="noreferrer">
                {board.sourceFolder.name.trim()}
              </a>
              {" · "}
              {t("expenses.importedAt")}: {formatImportedAt(board.importedAt, t("expenses.zone"))}
              {" · "}
              {t("expenses.readOnly")}
            </>
          ) : (
            t("expenses.sourceMissing")
          )}
        </p>
      </header>

      <section className="rounded-2xl border border-white/10 bg-[#111521] p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
          <div className="max-w-3xl">
            <h2 className="text-sm font-medium text-white">{t("expenses.syncTitle")}</h2>
            <p className="mt-1 text-xs text-zinc-500">{t("expenses.syncHint")}</p>
            {board.lastDriveSyncAt ? (
              <p className="mt-2 text-xs text-zinc-500">
                {t("expenses.lastSync")}: {formatImportedAt(board.lastDriveSyncAt, t("expenses.zone"))}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={() => void onSync()}
            disabled={syncPhase !== "idle"}
            className="shrink-0 rounded-lg bg-[#ff6a32] px-4 py-2 text-sm font-medium text-white hover:bg-[#ff814f] disabled:opacity-60"
          >
            {syncPhase === "checking"
              ? t("expenses.syncChecking")
              : syncPhase === "syncing"
                ? t("expenses.syncPending")
                : t("expenses.syncAction")}
          </button>
        </div>
        <div className="mt-3 space-y-2 text-xs text-zinc-400">
          {syncPhase === "checking" && !sync ? <p>{t("expenses.syncChecking")}</p> : null}
          {sync?.error === "not-configured" ? <p>{t("expenses.syncNotConfigured")}</p> : null}
          {sync?.error && sync.error !== "not-configured" && sync.error !== "unauthorized" ? (
            <p>{t("expenses.syncError")} {sync.error}</p>
          ) : null}
          {sync && !sync.error && sync.listed && didSync ? <p className="text-teal-300">{t("expenses.syncImported")}</p> : null}
          {sync && !sync.error && sync.listed && !didSync && sync.newFiles.length === 0 ? (
            <p className="text-teal-300">{t("expenses.syncNoNew")}</p>
          ) : null}
          {sync && !sync.error && sync.listed && !didSync && sync.newFiles.length > 0 ? (
            <p>{t("expenses.syncNewReady")}</p>
          ) : null}
          {sync ? (
            <p>
              {t("expenses.knownFiles")}: {sync.knownFileCount}
              {sync.listed ? (
                <>
                  {" · "}
                  {t("expenses.syncSkippedLabel")}: {sync.skipped.length}
                  {" · "}
                  {t("expenses.syncNewLabel")}: {sync.newFiles.length}
                </>
              ) : null}
              {didSync && sync.importedEntries != null ? (
                <>
                  {" · "}
                  +{sync.importedEntries} {t("expenses.rows")}
                  {typeof sync.importedEvidence === "number" ? ` · +${sync.importedEvidence}` : ""}
                </>
              ) : null}
            </p>
          ) : null}
          {skippedFiles?.length ? (
            <ul className="max-h-28 overflow-auto text-[11px] text-zinc-500">
              {skippedFiles.slice(0, 12).map((file) => (
                <li key={file.id}>
                  {t("expenses.syncSkippedLabel")}: {file.name}
                </li>
              ))}
            </ul>
          ) : null}
          {sync?.newFiles.length ? (
            <ul className="max-h-28 overflow-auto text-[11px] text-zinc-300">
              {sync.newFiles.slice(0, 12).map((file) => (
                <li key={file.id}>
                  {t("expenses.syncNewLabel")}: {file.name}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Metric label={t("expenses.rows")} value={String(board.entries.length)} />
        {board.totals.map((total) => (
          <Metric
            key={total.currency}
            label={`${t("expenses.total")} ${total.currency}`}
            value={formatTotal(total.amount)}
            detail={`${total.count} ${t("expenses.rows")}`}
          />
        ))}
        <Metric
          label={t("expenses.unknownCurrency")}
          value={board.unknownCurrencyCount ? String(board.unknownCurrencyCount) : "0"}
          detail={t("expenses.unknownCurrencyHint")}
        />
      </section>

      <section className="rounded-2xl border border-white/10 bg-[#111521] p-4">
        <h2 className="mb-3 text-sm font-medium text-white">{t("expenses.addTitle")}</h2>
        <p className="mb-4 text-xs text-zinc-500">{t("expenses.addHint")}</p>
        <form
          ref={formRef}
          className="grid gap-3 md:grid-cols-4"
          action={async (formData) => {
            setFormError(null);
            const result = await createLocalExpense(formData);
            if (!result.ok) {
              setFormError(result.error);
              return;
            }
            formRef.current?.reset();
            const dateInput = formRef.current?.elements.namedItem("date");
            if (dateInput instanceof HTMLInputElement) dateInput.value = todayInShanghai();
          }}
        >
          <Field label={t("expenses.colDate")}>
            <input required type="date" name="date" className={inputClass} defaultValue={todayInShanghai()} />
          </Field>
          <Field label={t("expenses.colType")}>
            <select required name="type" className={inputClass} defaultValue="expense">
              <option value="expense">{t("expenses.typeExpense")}</option>
              <option value="claim">{t("expenses.typeClaim")}</option>
            </select>
          </Field>
          <Field label={t("expenses.colAmount")}>
            <input required type="number" step="0.01" min="0" name="amount" className={inputClass} />
          </Field>
          <Field label={t("expenses.colCurrency")}>
            <input required name="currency" list="expense-currencies" defaultValue="MYR" autoComplete="off" className={inputClass} />
            <datalist id="expense-currencies">
              <option value="MYR" />
              <option value="CNY" />
            </datalist>
          </Field>
          <Field label={t("expenses.colCategory")}>
            <select required name="category" defaultValue="" className={inputClass}>
              <option value="" disabled>
                {t("expenses.colCategory")}
              </option>
              {CLEAN_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category === CATEGORY_OTHER ? t("expenses.categoryOther") : category}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t("expenses.colPayee")}>
            <input name="payee" className={inputClass} />
          </Field>
          <Field label={t("expenses.colNote")} className="md:col-span-2">
            <input name="note" className={inputClass} />
          </Field>
          <Field label={t("expenses.driveLink")} className="md:col-span-4">
            <input
              type="url"
              name="driveUrl"
              inputMode="url"
              placeholder="https://drive.google.com/..."
              autoComplete="off"
              className={inputClass}
            />
          </Field>
          {formError === "invalid-drive-url" ? (
            <p className="md:col-span-4 m-0 text-[13px] text-[#ff6a32]">{t("expenses.driveLinkHint")}</p>
          ) : formError === "incomplete" ? (
            <p className="md:col-span-4 m-0 text-[13px] text-[#ff6a32]">{t("expenses.addIncomplete")}</p>
          ) : null}
          <div className="md:col-span-4">
            <SubmitButton label={t("expenses.addSubmit")} pendingLabel={t("expenses.addSubmitPending")} />
          </div>
        </form>
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-end gap-3">
          <Field label={t("expenses.filterType")}>
            <select className={inputClass} value={typeFilter} onChange={(event) => setTypeFilter(event.target.value as TypeFilter)}>
              <option value="all">{t("expenses.filterAll")}</option>
              <option value="claim">{t("expenses.typeClaim")}</option>
              <option value="expense">{t("expenses.typeExpense")}</option>
              <option value="unknown">{UNKNOWN}</option>
            </select>
          </Field>
          <Field label={t("expenses.filterStatus")}>
            <select className={inputClass} value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as StatusFilter)}>
              <option value="all">{t("expenses.filterAll")}</option>
              <option value="submitted">{t("expenses.statusSubmitted")}</option>
              <option value="approved">{t("expenses.statusApproved")}</option>
              <option value="paid">{t("expenses.statusPaid")}</option>
              <option value="rejected">{t("expenses.statusRejected")}</option>
              <option value="unknown">{UNKNOWN}</option>
            </select>
          </Field>
          <Field label={t("expenses.filterSearch")}>
            <input className={cn(inputClass, "w-64")} value={query} onChange={(event) => setQuery(event.target.value)} />
          </Field>
          <p className="pb-2 text-xs text-zinc-500">
            {rows.length}/{board.entries.length}
          </p>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#111521]">
          <table className="min-w-full border-collapse text-left">
            <thead className="bg-white/5 text-xs uppercase tracking-wide text-zinc-400">
              <tr>
                <Th>{t("expenses.colDate")}</Th>
                <Th>{t("expenses.colType")}</Th>
                <Th className="text-right">{t("expenses.colAmount")}</Th>
                <Th>{t("expenses.colCurrency")}</Th>
                <Th>{t("expenses.colCategory")}</Th>
                <Th>{t("expenses.colPayee")}</Th>
                <Th>{t("expenses.colStatus")}</Th>
                <Th>{t("expenses.colNote")}</Th>
                <Th>{t("expenses.colSource")}</Th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-3 py-8 text-center text-zinc-500">
                    {board.sourceAvailable ? t("expenses.emptyFilter") : t("expenses.sourceMissing")}
                  </td>
                </tr>
              ) : (
                rows.map((entry) => <EntryRow key={entry.id} entry={entry} typeLabel={typeLabel} statusLabel={statusLabel} />)
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-2xl border border-white/10 bg-[#111521] p-4">
        <h2 className="mb-2 text-sm font-medium text-white">{t("expenses.evidenceTitle")}</h2>
        <p className="mb-3 text-xs text-zinc-500">{t("expenses.evidenceHint")}</p>
        <ul className="space-y-1.5 text-sm">
          {board.evidence.map((file) => (
            <li key={`${file.folder}-${file.name}-${file.url}`} className="text-zinc-300">
              <a className="text-[#089fac] underline-offset-2 hover:underline" href={file.url} target="_blank" rel="noreferrer">
                {file.name}
              </a>
              <span className="text-zinc-500"> — {file.folder}. {file.note}</span>
            </li>
          ))}
        </ul>
        {board.unusedSources.length > 0 ? (
          <ul className="mt-3 space-y-1.5 text-sm text-zinc-500">
            {board.unusedSources.map((file) => (
              <li key={file.url}>
                <a className="text-zinc-400 underline-offset-2 hover:underline" href={file.url} target="_blank" rel="noreferrer">
                  {file.name}
                </a>
                {" — "}
                {file.note}
              </li>
            ))}
          </ul>
        ) : null}
      </section>
    </div>
  );
}

function EntryRow({
  entry,
  typeLabel,
  statusLabel,
}: {
  entry: LedgerEntry;
  typeLabel: (type: ExpenseType | null) => string;
  statusLabel: (status: ExpenseStatus | null, raw: string | null) => string;
}) {
  const { t } = useLocale();
  return (
    <tr className="border-t border-white/5 align-top hover:bg-white/[0.03]">
      <Td>
        <div>{displayDate(entry)}</div>
        {entry.dateRaw && entry.dateRaw !== entry.date ? (
          <div className="text-[11px] text-zinc-500">{entry.dateRaw}</div>
        ) : null}
      </Td>
      <Td>{typeLabel(entry.type)}</Td>
      <Td className="text-right font-medium text-white">{displayAmount(entry)}</Td>
      <Td>{displayCurrency(entry)}</Td>
      <Td>{displayText(entry.category)}</Td>
      <Td>{displayText(entry.payee)}</Td>
      <Td>
        <span className={statusClass(entry.status)}>{statusLabel(entry.status, entry.statusRaw)}</span>
        {entry.statusRaw && entry.status ? (
          <div className="text-[11px] text-zinc-500">{entry.statusRaw}</div>
        ) : null}
      </Td>
      <Td className="max-w-[220px] text-zinc-400">{displayText(entry.note)}</Td>
      <Td>
        {entry.source === "local" ? (
          <span className="text-zinc-400">local</span>
        ) : entry.sourceUrl ? (
          <a className="text-[#089fac] underline-offset-2 hover:underline" href={entry.sourceUrl} target="_blank" rel="noreferrer">
            {displayText(entry.sourceSheet || entry.sourceFile)}
          </a>
        ) : (
          displayText(entry.sourceSheet || entry.sourceFile)
        )}
        {entry.evidenceUrl ? (
          <div>
            <a className="text-[11px] text-[#ff6a32] underline-offset-2 hover:underline" href={entry.evidenceUrl} target="_blank" rel="noreferrer">
              {t("expenses.driveLink")}
            </a>
          </div>
        ) : null}
      </Td>
    </tr>
  );
}

function Metric({ label, value, detail }: { label: string; value: string; detail?: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#111521] px-4 py-3">
      <div className="text-xs uppercase tracking-wide text-zinc-500">{label}</div>
      <div className="mt-1 text-xl font-semibold text-white">{value}</div>
      {detail ? <div className="mt-1 text-xs text-zinc-500">{detail}</div> : null}
    </div>
  );
}

function Field({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <label className={cn("flex flex-col gap-1 text-xs text-zinc-400", className)}>
      {label}
      {children}
    </label>
  );
}

function Th({ children, className }: { children: ReactNode; className?: string }) {
  return <th className={cn("px-3 py-2 font-medium", className)}>{children}</th>;
}

function Td({ children, className }: { children: ReactNode; className?: string }) {
  return <td className={cn("px-3 py-2 text-zinc-300", className)}>{children}</td>;
}

const inputClass =
  "rounded-lg border border-white/10 bg-[#0c1018] px-3 py-2 text-sm text-zinc-100 outline-none focus:border-[#089fac]";
