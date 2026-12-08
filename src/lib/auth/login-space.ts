import { moduleForPath, roleCanAccessPath } from "@/lib/auth/permissions";
import type { LoginSpace, SessionPayload, UserRole } from "@/lib/auth/types";

export const STAFF_LOGIN_PATH = "/login";
export const CUSTOMER_LOGIN_PATH = "/customer/login";
export const STAFF_HOME_PATH = "/dashboard";
export const CUSTOMER_HOME_PATH = "/dashboard/account";

export function loginSpaceForRole(role: UserRole): LoginSpace {
  return role === "customer" ? "customer" : "staff";
}

/** Role and an explicit space claim must agree. Older tokens omit space and follow the role. */
export function sessionLoginSpace(payload: { role: UserRole; space?: LoginSpace }): LoginSpace | null {
  const fromRole = loginSpaceForRole(payload.role);
  if (payload.space && payload.space !== fromRole) return null;
  return fromRole;
}

export function loginPathForSpace(space: LoginSpace): string {
  return space === "customer" ? CUSTOMER_LOGIN_PATH : STAFF_LOGIN_PATH;
}

export function homePathForSpace(space: LoginSpace): string {
  return space === "customer" ? CUSTOMER_HOME_PATH : STAFF_HOME_PATH;
}

/** Logged-out visits to account and fortune go to the customer login. Other app paths go to staff. */
export function loginSpaceForPath(pathname: string): LoginSpace {
  if (pathname === CUSTOMER_LOGIN_PATH || pathname.startsWith(`${CUSTOMER_LOGIN_PATH}/`)) {
    return "customer";
  }
  if (pathname.startsWith("/dashboard")) {
    const mod = moduleForPath(pathname);
    if (mod === "account" || mod === "fortune") return "customer";
    return "staff";
  }
  return "staff";
}

function safeDashboardNext(rawNext: string | null): string | null {
  if (!rawNext || !rawNext.startsWith("/dashboard") || rawNext.startsWith("//") || rawNext.includes("\\")) {
    return null;
  }
  return rawNext;
}

export function postLoginPath(space: LoginSpace, rawNext: string | null): string {
  const fallback = homePathForSpace(space);
  const next = safeDashboardNext(rawNext);
  if (!next) return fallback;
  const path = next.split("?")[0] || next;
  if (space === "customer" && !roleCanAccessPath("customer", path)) return fallback;
  return next;
}

export function otherLoginPath(space: LoginSpace, rawNext: string | null): string {
  const base = loginPathForSpace(space === "staff" ? "customer" : "staff");
  const next = safeDashboardNext(rawNext);
  if (!next) return base;
  return `${base}?next=${encodeURIComponent(next)}`;
}

/**
 * Staff session wins on any dashboard path that role can open, so a shared browser
 * does not apply the customer cookie to staff tools. The customer cookie is used
 * when no staff session can open the path.
 */
export function pickLoginSession(
  pathname: string,
  staff: SessionPayload | null,
  customer: SessionPayload | null,
): SessionPayload | null {
  if (pathname.startsWith("/dashboard")) {
    if (staff && roleCanAccessPath(staff.role, pathname)) return staff;
    if (customer && roleCanAccessPath(customer.role, pathname)) return customer;
    if (loginSpaceForPath(pathname) === "customer") return customer ?? staff;
    return staff ?? customer;
  }
  return staff ?? customer;
}
