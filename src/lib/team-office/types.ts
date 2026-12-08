import type { MemberConfig, Pose } from "@/lib/team-office/roster";

export const UNKNOWN = "未知";
export const NO_OPEN_TASK = "No open task in 01-tasks";

export type MemberStatus = Pose | "unknown";

export type BoardMember = MemberConfig & {
  status: MemberStatus;
  task: string;
  artifact: string;
};

export type UsageSnapshot = {
  value: string;
  detail: string;
};

export type TeamOfficeBoard = {
  members: BoardMember[];
  asOf: string;
  sourcePath: string | null;
  sourceAvailable: boolean;
  usage: UsageSnapshot | null;
  dailySpend: UsageSnapshot | null;
};
