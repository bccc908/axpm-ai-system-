import { describe, expect, it } from "vitest";
import { createSessionToken } from "@/lib/auth/session";
import { readLoginSessions } from "@/lib/auth/login-sessions";
import { loginSpaceForRole } from "@/lib/auth/login-space";
import { CUSTOMER_SESSION_COOKIE, SESSION_COOKIE, type UserRole } from "@/lib/auth/types";

const STAFF_ROLES: UserRole[] = ["owner", "admin", "sales", "finance", "personal", "viewer"];

describe("staff and customer login spaces", () => {
  it("accepts only the customer role on the customer login", () => {
    expect(loginSpaceForRole("customer")).toBe("customer");
    for (const role of STAFF_ROLES) {
      expect(loginSpaceForRole(role)).toBe("staff");
    }
  });

  it("ignores a staff token presented in the customer cookie", async () => {
    const staff = await createSessionToken({
      sub: "staff-1",
      role: "owner",
      email: "owner@example.com",
      name: "Owner",
      space: "staff",
    });
    const sessions = await readLoginSessions((name) => (name === CUSTOMER_SESSION_COOKIE ? staff : undefined));
    expect(sessions.staff).toBeNull();
    expect(sessions.customer).toBeNull();
  });

  it("ignores a customer token that claims the staff space", async () => {
    const forged = await createSessionToken({
      sub: "customer-1",
      role: "customer",
      email: "customer@example.com",
      name: "Customer",
      space: "staff",
    });
    const sessions = await readLoginSessions((name) => (name === SESSION_COOKIE ? forged : undefined));
    expect(sessions.staff).toBeNull();
    expect(sessions.customer).toBeNull();
  });

  it("keeps a customer session in the customer cookie", async () => {
    const token = await createSessionToken({
      sub: "customer-1",
      role: "customer",
      email: "customer@example.com",
      name: "Customer",
      space: "customer",
    });
    const sessions = await readLoginSessions((name) => (name === CUSTOMER_SESSION_COOKIE ? token : undefined));
    expect(sessions.customer?.sub).toBe("customer-1");
    expect(sessions.staff).toBeNull();
  });

  it("still reads a legacy customer token from the staff cookie", async () => {
    const token = await createSessionToken({
      sub: "customer-1",
      role: "customer",
      email: "customer@example.com",
      name: "Customer",
    });
    const sessions = await readLoginSessions((name) => (name === SESSION_COOKIE ? token : undefined));
    expect(sessions.customer?.role).toBe("customer");
    expect(sessions.staff).toBeNull();
  });
});
