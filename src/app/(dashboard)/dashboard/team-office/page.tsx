import { redirect } from "next/navigation";
import { TeamOfficeBoard } from "@/components/team-office/team-office-board";
import { getServerSession } from "@/lib/auth/api-session";
import { roleCanAccessModule } from "@/lib/auth/permissions";
import { loadTeamOfficeBoard } from "@/lib/team-office/read-team-files";

export const metadata = {
  title: "AXPM // TEAM OFFICE",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

/** Owner/admin internal board. Data from team-files only; never invented. */
export default async function TeamOfficePage() {
  const ctx = await getServerSession();
  if (!ctx || !roleCanAccessModule(ctx.user.role, "teamOffice")) {
    redirect("/dashboard");
  }

  const board = loadTeamOfficeBoard();
  return <TeamOfficeBoard board={board} />;
}
