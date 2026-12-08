import { describe, expect, it } from "vitest";
import {
  NAV_MODULE,
  moduleForPath,
  modulesForRole,
  roleCanAccessModule,
  roleCanAccessPath,
} from "@/lib/auth/permissions";
import type { UserRole } from "@/lib/auth/types";

const PATH = "/dashboard/team-office";
const CRM_TEAM = "/dashboard/team";
const BLOCKED: UserRole[] = ["customer", "sales", "finance", "personal", "viewer"];

describe("team office page access", () => {
  it("maps the route to teamOffice, not the CRM team module", () => {
    expect(moduleForPath(PATH)).toBe("teamOffice");
    expect(moduleForPath(`${PATH}/extra`)).toBe("teamOffice");
    expect(NAV_MODULE[PATH]).toBe("teamOffice");
    expect(moduleForPath(PATH)).not.toBe("team");
    expect(moduleForPath(CRM_TEAM)).toBe("team");
  });

  it("allows owner and admin only", () => {
    for (const role of ["owner", "admin"] as const) {
      expect(modulesForRole(role)).toContain("teamOffice");
      expect(roleCanAccessModule(role, "teamOffice")).toBe(true);
      expect(roleCanAccessPath(role, PATH)).toBe(true);
    }
  });

  it("hides the page from sales even though sales can open /dashboard/team", () => {
    expect(roleCanAccessPath("sales", CRM_TEAM)).toBe(true);
    for (const role of BLOCKED) {
      expect(modulesForRole(role)).not.toContain("teamOffice");
      expect(roleCanAccessModule(role, "teamOffice")).toBe(false);
      expect(roleCanAccessPath(role, PATH)).toBe(false);
    }
  });

  it("does not grant teamOffice by hanging it off fortune or account", () => {
    expect(roleCanAccessPath("customer", "/dashboard/fortune")).toBe(true);
    expect(roleCanAccessPath("customer", "/dashboard/account")).toBe(true);
    expect(roleCanAccessPath("customer", PATH)).toBe(false);
  });
});
