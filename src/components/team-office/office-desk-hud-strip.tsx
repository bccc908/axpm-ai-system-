"use client";

import type { DeskHudModel } from "@/components/team-office/office-desk-hud";

export function OfficeDeskHudStrip(props: {
  model: DeskHudModel;
  title: string;
  asOfText: string;
  sourceLabel: string;
  workingLabel: string;
  waitingLabel: string;
  blockedLabel: string;
  spendLabel: string;
  spendEmptyLabel: string;
  handoffTitle: string;
}) {
  const { model } = props;
  const working = model.metrics.find((metric) => metric.key === "working");
  const waiting = model.metrics.find((metric) => metric.key === "waiting");
  const blocked = model.metrics.find((metric) => metric.key === "blocked");
  const spend = model.metrics.find((metric) => metric.key === "spend");
  const spendText = spend?.empty ? props.spendEmptyLabel : (spend?.value ?? "");

  return (
    <div className="office-desk-hud-strip office-desk-hud-pulse" data-hud-strip="true">
      <div className="office-desk-hud-strip-main">
        <p className="office-desk-hud-kicker">{props.title}</p>
        <p className="office-desk-hud-meta">{props.asOfText}</p>
        <p className="office-desk-hud-meta" data-hud-source={model.sourceAvailable ? "on" : "off"}>
          {props.sourceLabel}
        </p>
      </div>
      <dl className="office-desk-hud-metrics">
        <div>
          <dt>{props.workingLabel}</dt>
          <dd data-hud-metric="working">{working?.value}</dd>
        </div>
        <div>
          <dt>{props.waitingLabel}</dt>
          <dd data-hud-metric="waiting">{waiting?.value}</dd>
        </div>
        <div>
          <dt>{props.blockedLabel}</dt>
          <dd data-hud-metric="blocked">{blocked?.value}</dd>
        </div>
        <div>
          <dt>{props.spendLabel}</dt>
          <dd data-hud-metric="spend">{spendText}</dd>
        </div>
      </dl>
      {model.handoff ? (
        <p className="office-desk-hud-handoff" data-hud-handoff={`${model.handoff.giverId}->${model.handoff.receiverId}`}>
          <span>{props.handoffTitle}</span>
          {`${model.handoff.giverSeat} → ${model.handoff.receiverSeat}`}
        </p>
      ) : null}
    </div>
  );
}
