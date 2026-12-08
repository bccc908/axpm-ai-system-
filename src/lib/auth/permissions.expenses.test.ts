import { describe, expect, it } from "vitest";
import {
  NAV_MODULE,
  moduleForPath,
  modulesForRole,
  roleCanAccessModule,
  roleCanAccessPath,
} from "@/lib/auth/permissions";
import type { UserRole } from "@/lib/auth/types";

const PATH = "/dashboard/expenses";
const FINANCE = "/dashboard/finance";
const BLOCKED: UserRole[] = ["customer", "sales", "finance", "personal", "viewer"];

describe("expenses ledger page access", () => {
  it("maps the route to expenses, not the finance module", () => {
    expect(moduleForPath(PATH)).toBe("expenses");
    expect(moduleForPath(`${PATH}/extra`)).toBe("expenses");
    expect(NAV_MODULE[PATH]).toBe("expenses");
    expect(moduleForPath(PATH)).not.toBe("finance");
    expect(moduleForPath(FINANCE)).toBe("finance");
  });

  it("allows owner and admin only", () => {
    for (const role of ["owner", "admin"] as const) {
      expect(modulesForRole(role)).toContain("expenses");
      expect(roleCanAccessModule(role, "expenses")).toBe(true);
      expect(roleCanAccessPath(role, PATH)).toBe(true);
    }
  });

  it("hides the page from the finance role even though that role can open /dashboard/finance", () => {
    expect(roleCanAccessPath("finance", FINANCE)).toBe(true);
    for (const role of BLOCKED) {
      expect(modulesForRole(role)).not.toContain("expenses");
      expect(roleCanAccessModule(role, "expenses")).toBe(false);
      expect(roleCanAccessPath(role, PATH)).toBe(false);
    }
  });

  it("does not grant expenses by hanging it off fortune or account", () => {
    expect(roleCanAccessPath("customer", "/dashboard/fortune")).toBe(true);
    expect(roleCanAccessPath("customer", "/dashboard/account")).toBe(true);
    expect(roleCanAccessPath("customer", PATH)).toBe(false);
  });
});
