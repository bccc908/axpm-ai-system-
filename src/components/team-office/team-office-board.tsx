"use client";

import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import {
  UNKNOWN,
  type BoardMember,
  type MemberStatus,
  type TeamOfficeBoard as BoardData,
} from "@/lib/team-office/types";
import { useLocale } from "@/components/providers/locale-provider";
import { cn } from "@/lib/utils";
import { MiniAvatar, statusColor } from "@/components/team-office/character-avatar";
import { OfficeFloor } from "@/components/team-office/office-floor";
import {
  DEFAULT_DESK_THEME,
  DEFAULT_FLOOR_MODE,
  type DeskTheme,
  buildDeskHudModel,
} from "@/components/team-office/office-desk-hud";
import { OfficeDeskHudStrip } from "@/components/team-office/office-desk-hud-strip";
import "@/components/team-office/office-desk-hud.css";

const Office3DView = dynamic(
  () => import("@/components/team-office/office-3d").then((module) => module.Office3DView),
  { ssr: false },
);

type View = "office" | "org" | "problems";

function statusTone(status: MemberStatus): string {
  if (status === "blocked") return "text-red-400";
  if (status === "waiting") return "text-amber-400";
  if (status === "working") return "text-teal-300";
  if (status === "unknown") return "text-muted";
  return "text-muted";
}

function countLabel(value: number, available: boolean): string {
  return available ? String(value) : UNKNOWN;
}

export function TeamOfficeBoard({ board }: { board: BoardData }) {
  const { t } = useLocale();
  const [view, setView] = useState<View>("office");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [floorMode, setFloorMode] = useState<"2d" | "3d">(DEFAULT_FLOOR_MODE);
  const [deskTheme, setDeskTheme] = useState<DeskTheme>(DEFAULT_DESK_THEME);
  const [resetNonce, setResetNonce] = useState(0);
  const [webglFailed, setWebglFailed] = useState(false);
  const selected = board.members.find((member) => member.id === selectedId) ?? null;

  const statusLabel = (status: MemberStatus) => {
    if (status === "blocked") return t("teamOffice.statusBlocked");
    if (status === "waiting") return t("teamOffice.statusWaiting");
    if (status === "working") return t("teamOffice.statusWorking");
    if (status === "unknown") return UNKNOWN;
    return t("teamOffice.statusIdle");
  };

  const blockedMembers = board.sourceAvailable
    ? board.members.filter((member) => member.status === "blocked")
    : [];
  const waitingMembers = board.sourceAvailable
    ? board.members.filter((member) => member.status === "waiting")
    : [];
  const workingMembers = board.sourceAvailable
    ? board.members.filter((member) => member.status === "working")
    : [];
  const ticketMembers = [...blockedMembers, ...waitingMembers];
  const problemMembers = ticketMembers;

  const departments = useMemo(() => {
    const order: string[] = [];
    for (const member of board.members) {
      if (!order.includes(member.department)) order.push(member.department);
    }
    return order.map((name) => ({
      name,
      members: board.members.filter((member) => member.department === name),
    }));
  }, [board.members]);

  const wide3D = view === "office" && floorMode === "3d" && !webglFailed;

  const spendValue = board.dailySpend?.value ?? UNKNOWN;
  const spendDetail = board.dailySpend?.detail ?? "";

  const metrics = [
    {
      key: "working",
      label: t("teamOffice.working"),
      value: countLabel(workingMembers.length, board.sourceAvailable),
      detail: board.sourceAvailable ? workingMembers.map((member) => member.name).join(", ") : "",
      tone: "text-teal-300",
    },
    {
      key: "waiting",
      label: t("teamOffice.waiting"),
      value: countLabel(waitingMembers.length, board.sourceAvailable),
      detail: board.sourceAvailable ? waitingMembers.map((member) => member.name).join(", ") : "",
      tone: "text-amber-400",
    },
    {
      key: "blocked",
      label: t("teamOffice.blocked"),
      value: countLabel(blockedMembers.length, board.sourceAvailable),
      detail: board.sourceAvailable ? blockedMembers.map((member) => member.name).join(", ") : "",
      tone: "text-red-400",
    },
    {
      key: "spend",
      label: t("teamOffice.spendTitle"),
      value: spendValue,
      detail: spendDetail,
      tone: "text-foreground",
    },
  ];

  const hudModel = useMemo(() => buildDeskHudModel(board), [board]);

  const tabs: { id: View; label: string }[] = [
    { id: "office", label: t("teamOffice.officeToggle") },
    { id: "org", label: t("teamOffice.orgToggle") },
    { id: "problems", label: t("teamOffice.problemsToggle") },
  ];

  const dimIds =
    view === "problems" ? new Set(board.members.filter((member) => !problemMembers.includes(member)).map((m) => m.id)) : undefined;

  const select = (id: string) => setSelectedId(id ? id : null);

  return (
    <div
      className={cn("space-y-4 p-6", deskTheme === "hud" && "office-desk-hud")}
      data-desk-theme={deskTheme}
      data-floor-mode={floorMode}
    >
      <div className="flex flex-wrap items-end justify-between gap-3" data-hud-chrome="true">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">{t("teamOffice.kicker")}</p>
          <h1 className="text-xl font-semibold text-foreground">{t("teamOffice.title")}</h1>
        </div>
        <p className="text-xs text-muted">{t("teamOffice.asOf").replace("{time}", board.asOf)}</p>
      </div>

      {deskTheme === "hud" ? (
        <OfficeDeskHudStrip
          model={hudModel}
          title={t("teamOffice.title")}
          asOfText={t("teamOffice.asOf").replace("{time}", board.asOf)}
          sourceLabel={board.sourceAvailable ? t("teamOffice.sourceOn") : t("teamOffice.sourceOff")}
          workingLabel={t("teamOffice.working")}
          waitingLabel={t("teamOffice.waiting")}
          blockedLabel={t("teamOffice.blocked")}
          spendLabel={t("teamOffice.spendTitle")}
          spendEmptyLabel={t("teamOffice.spendEmpty")}
          handoffTitle={t("teamOffice.handoffTitle")}
        />
      ) : null}

      <div className="rounded-md border border-card-border bg-surface px-4 py-3 text-sm text-muted" data-hud-chrome="true">
        {board.sourceAvailable ? t("teamOffice.noteReady") : t("teamOffice.noteMissing")}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric) => (
          <div key={metric.key} className="rounded-md border border-card-border bg-surface px-4 py-3" data-hud-chrome="true">
            <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">{metric.label}</p>
            <p className={cn("mt-1 text-2xl font-semibold", metric.tone)}>{metric.value}</p>
            {metric.detail ? <p className="mt-1 truncate text-xs text-muted">{metric.detail}</p> : null}
          </div>
        ))}
      </div>

      <div className={cn("grid gap-4 xl:items-start", wide3D
        ? "md:grid-cols-2"
        : "xl:grid-cols-[220px_minmax(0,1fr)_320px]")}>
        <aside className="rounded-md border border-card-border bg-surface px-3 py-4" data-hud-chrome="true">
          <h2 className="px-1 text-sm font-semibold text-foreground">{t("teamOffice.departmentsTitle")}</h2>
          <ul className="mt-3 space-y-3">
            {departments.map((department) => (
              <li key={department.name}>
                <button
                  type="button"
                  onClick={() => select(department.members[0]?.id ?? "")}
                  className="flex w-full items-center justify-between gap-2 rounded px-1 text-left hover:text-foreground"
                >
                  <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">{department.name}</span>
                  <span className="text-[11px] text-muted">{department.members.length}</span>
                </button>
                <div className="mt-1.5 flex flex-wrap gap-1 px-1">
                  {department.members.map((member) => (
                    <button
                      key={member.id}
                      type="button"
                      onClick={() => setSelectedId(member.id)}
                      className={cn(
                        "rounded border px-1.5 py-0.5 text-[11px] transition-colors",
                        selectedId === member.id
                          ? "border-accent bg-accent/10 text-foreground"
                          : "border-card-border bg-background text-muted hover:border-accent/50 hover:text-foreground",
                      )}
                    >
                      <span
                        className="mr-1 inline-block h-1.5 w-1.5 rounded-full"
                        style={{ background: statusColor(member.status, selectedId === member.id) }}
                      />
                      {member.seat}
                    </button>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        </aside>

        <section className={cn("min-w-0 rounded-md border border-card-border bg-surface", wide3D && "order-first md:col-span-2")} data-hud-chrome="true">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-card-border px-4 py-3">
            <p className="text-xs text-muted">{t("teamOffice.caption")}</p>
            <div className="flex flex-wrap items-center gap-2">
              {view === "office" ? (
                <div className="flex items-center gap-2">
                  <div className="flex rounded-md border border-card-border p-0.5" role="group" aria-label={t("teamOffice.viewMode")}>
                    <button
                      type="button"
                      data-floor-mode="2d"
                      onClick={() => setFloorMode("2d")}
                      className={cn(
                        "rounded px-3 py-1.5 text-xs font-medium transition-colors",
                        floorMode === "2d" ? "bg-accent text-accent-foreground" : "text-muted hover:text-foreground",
                      )}
                    >
                      {t("teamOffice.view2d")}
                    </button>
                    <button
                      type="button"
                      data-floor-mode="3d"
                      onClick={() => {
                        if (webglFailed) return;
                        setFloorMode("3d");
                      }}
                      className={cn(
                        "rounded px-3 py-1.5 text-xs font-medium transition-colors",
                        floorMode === "3d" && !webglFailed ? "bg-accent text-accent-foreground" : "text-muted hover:text-foreground",
                      )}
                    >
                      {t("teamOffice.view3d")}
                    </button>
                  </div>
                  {floorMode === "3d" && !webglFailed ? (
                    <button
                      type="button"
                      data-reset-view="true"
                      onClick={() => {
                        setSelectedId(null);
                        setResetNonce((value) => value + 1);
                      }}
                      className="rounded-md border border-card-border px-3 py-1.5 text-xs font-medium text-muted hover:text-foreground"
                    >
                      {t("teamOffice.resetView")}
                    </button>
                  ) : null}
                  <div className="flex rounded-md border border-card-border p-0.5" role="group" aria-label={t("teamOffice.deskThemeMode")}>
                    <button
                      type="button"
                      data-desk-theme-option="default"
                      onClick={() => setDeskTheme("default")}
                      className={cn(
                        "rounded px-3 py-1.5 text-xs font-medium transition-colors",
                        deskTheme === "default" ? "bg-accent text-accent-foreground" : "text-muted hover:text-foreground",
                      )}
                    >
                      {t("teamOffice.deskThemeDefault")}
                    </button>
                    <button
                      type="button"
                      data-desk-theme-option="hud"
                      onClick={() => setDeskTheme("hud")}
                      className={cn(
                        "rounded px-3 py-1.5 text-xs font-medium transition-colors",
                        deskTheme === "hud" ? "bg-accent text-accent-foreground" : "text-muted hover:text-foreground",
                      )}
                    >
                      {t("teamOffice.deskThemeHud")}
                    </button>
                  </div>
                </div>
              ) : null}
            <div className="flex rounded-md border border-card-border p-0.5">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setView(tab.id)}
                  className={cn(
                    "rounded px-3 py-1.5 text-xs font-medium transition-colors",
                    view === tab.id ? "bg-accent text-accent-foreground" : "text-muted hover:text-foreground",
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            </div>
          </div>

          <div className="p-3">
            {view === "org" ? (
              <div className="space-y-5 px-2 py-4" onClick={() => setSelectedId(null)}>
                {board.members
                  .filter((member) => member.id === "ceo")
                  .map((member) => (
                    <div key={member.id} className="flex justify-center">
                      <OrgCard
                        member={member}
                        selected={member.id === selectedId}
                        statusLabel={statusLabel(member.status)}
                        onSelect={setSelectedId}
                      />
                    </div>
                  ))}
                <div className="mx-auto h-6 w-px bg-card-border" />
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {departments
                    .map((department) => ({
                      ...department,
                      members: department.members.filter((member) => member.id !== "ceo"),
                    }))
                    .filter((department) => department.members.length > 0)
                    .map((department) => (
                      <div key={department.name} className="space-y-2">
                        <p className="px-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">{department.name}</p>
                        {department.members.map((member) => (
                          <OrgCard
                            key={member.id}
                            member={member}
                            selected={member.id === selectedId}
                            statusLabel={statusLabel(member.status)}
                            onSelect={setSelectedId}
                          />
                        ))}
                      </div>
                    ))}
                </div>
              </div>
            ) : view === "problems" && problemMembers.length === 0 ? (
              <p className="px-4 py-16 text-center text-sm text-muted">
                {board.sourceAvailable ? t("teamOffice.problemsEmpty") : UNKNOWN}
              </p>
            ) : view === "office" && floorMode === "3d" && !webglFailed ? (
              <Office3DView
                members={board.members}
                selectedId={selectedId}
                statusLabel={(member) => statusLabel(member.status)}
                onSelect={select}
                ariaLabel={t("teamOffice.office")}
                resetNonce={resetNonce}
                onUnavailable={() => {
                  setWebglFailed(true);
                  setFloorMode("2d");
                }}
              />
            ) : (
              <OfficeFloor
                members={board.members}
                selectedId={selectedId}
                dimIds={view === "problems" ? dimIds : undefined}
                statusLabel={(member) => statusLabel(member.status)}
                onSelect={select}
                ariaLabel={view === "problems" ? t("teamOffice.problems") : t("teamOffice.office")}
              />
            )}
            {webglFailed && view === "office" ? (
              <p className="px-1 pt-2 text-xs text-muted">{t("teamOffice.webglFallback")}</p>
            ) : null}
          </div>
        </section>

        <aside className="space-y-4" data-hud-chrome="true">
          <section className="rounded-md border border-card-border bg-surface px-4 py-4">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-sm font-semibold text-foreground">{t("teamOffice.ticketsTitle")}</h2>
              <p className="text-xs text-muted">{countLabel(ticketMembers.length, board.sourceAvailable)}</p>
            </div>
            {!board.sourceAvailable ? (
              <p className="mt-3 text-sm text-muted">{UNKNOWN}</p>
            ) : ticketMembers.length === 0 ? (
              <p className="mt-3 text-sm text-muted">{t("teamOffice.ticketsEmpty")}</p>
            ) : (
              <ul className="mt-3 space-y-3">
                {ticketMembers.map((member) => (
                  <li key={member.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(member.id)}
                      className={cn(
                        "w-full rounded-md border px-3 py-2.5 text-left transition-colors",
                        selectedId === member.id ? "border-accent bg-accent/10" : "border-card-border bg-background hover:border-accent/50",
                      )}
                    >
                      <div className="flex items-start gap-2">
                        <MiniAvatar member={member} size={32} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-foreground">{member.name}</p>
                          <p className={cn("mt-0.5 text-xs", statusTone(member.status))}>{statusLabel(member.status)}</p>
                          <p className="mt-1 line-clamp-3 text-xs text-muted">{member.task}</p>
                        </div>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-md border border-card-border bg-surface px-4 py-4">
            <h2 className="text-sm font-semibold text-foreground">{t("teamOffice.spendTitle")}</h2>
            <p className="mt-2 text-2xl font-semibold text-foreground">{spendValue}</p>
            {spendDetail ? <p className="mt-1 text-xs text-muted">{spendDetail}</p> : null}
            {!board.dailySpend ? <p className="mt-2 text-xs text-muted">{t("teamOffice.spendEmpty")}</p> : null}
          </section>

          <section className="rounded-md border border-card-border bg-surface px-4 py-4">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-sm font-semibold text-foreground">{t("teamOffice.nextTitle")}</h2>
              <p className="text-xs text-muted">
                {t("teamOffice.nextWaiting")}
                {board.sourceAvailable ? ` ${waitingMembers.length}` : ` ${UNKNOWN}`}
              </p>
            </div>
            {waitingMembers.length === 0 ? (
              <p className="mt-3 text-sm text-muted">{t("teamOffice.nextEmpty")}</p>
            ) : (
              <ul className="mt-3 space-y-3">
                {waitingMembers.map((member) => (
                  <li key={member.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(member.id)}
                      className={cn(
                        "w-full rounded-md border px-3 py-2.5 text-left transition-colors",
                        selectedId === member.id ? "border-accent bg-accent/10" : "border-card-border bg-background hover:border-accent/50",
                      )}
                    >
                      <div className="flex items-start gap-2">
                        <MiniAvatar member={member} size={32} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-foreground">{member.name}</p>
                          <p className="mt-0.5 text-xs text-amber-400">{statusLabel(member.status)}</p>
                          <p className="mt-1 line-clamp-3 text-xs text-muted">{member.task}</p>
                          {member.artifact && member.artifact !== UNKNOWN ? (
                            <p className="mt-1 break-all font-mono text-[10px] text-muted">{member.artifact}</p>
                          ) : null}
                        </div>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-md border border-card-border bg-surface px-4 py-4">
            {selected ? (
              <>
                <div className="flex items-start gap-3">
                  <MiniAvatar member={selected} size={44} />
                  <div className="min-w-0">
                    <h2 className="text-sm font-semibold text-foreground">{selected.name}</h2>
                    <p className="text-xs text-muted">{selected.seat}</p>
                    <p className={cn("mt-1 text-xs font-medium", statusTone(selected.status))}>{statusLabel(selected.status)}</p>
                  </div>
                </div>
                <dl className="mt-3 space-y-3">
                  <Detail label={t("teamOffice.role")} value={selected.role} />
                  <Detail label={t("teamOffice.department")} value={selected.department} />
                  <Detail label={t("teamOffice.reportsTo")} value={selected.reportsTo} />
                  <Detail label={t("teamOffice.currentTask")} value={selected.task} />
                  <Detail label={t("teamOffice.latestFile")} value={selected.artifact} mono />
                </dl>
              </>
            ) : (
              <p className="text-sm text-muted">{t("teamOffice.caption")}</p>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}

function OrgCard(props: {
  member: BoardMember;
  selected: boolean;
  statusLabel: string;
  onSelect: (id: string) => void;
}) {
  const { member, selected, statusLabel, onSelect } = props;
  return (
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation();
        onSelect(member.id);
      }}
      className={cn(
        "flex w-full items-start gap-2 rounded-md border px-3 py-2 text-left transition-colors",
        selected ? "border-accent bg-accent/10" : "border-card-border bg-background hover:border-accent/50",
      )}
    >
      <MiniAvatar member={member} size={36} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-foreground">{member.name}</p>
        <p className="truncate text-xs text-muted">{member.seat}</p>
        <p className="mt-1 text-xs" style={{ color: statusColor(member.status, selected) }}>
          {statusLabel}
        </p>
      </div>
    </button>
  );
}

function Detail(props: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <dt className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">{props.label}</dt>
      <dd className={cn("mt-1 text-sm text-foreground", props.mono && "break-all font-mono text-xs")}>{props.value}</dd>
    </div>
  );
}
