import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  CUSTOMER_LOGIN_PATH,
  STAFF_LOGIN_PATH,
  homePathForSpace,
  loginPathForSpace,
  loginSpaceForPath,
  loginSpaceForRole,
  pickLoginSession,
} from "@/lib/auth/login-space";
import { readLoginSessions } from "@/lib/auth/login-sessions";
import { roleCanAccessPath } from "@/lib/auth/permissions";
import { publicRequestOrigin } from "@/lib/auth/session";

const PUBLIC_PAGE_PREFIXES = [
  STAFF_LOGIN_PATH,
  CUSTOMER_LOGIN_PATH,
  "/privacy",
  "/signup",
  "/register",
  "/widget",
];

const PUBLIC_API_PREFIXES = [
  "/api/auth/login",
  "/api/auth/customer-login",
  "/api/auth/logout",
  "/api/auth/setup",
  "/api/auth/signup",
  "/api/auth/me",
  "/api/public/",
  "/api/v1/",
  "/api/webhooks/",
  "/api/widget/",
  "/api/gold-signals/atas",
  "/api/gold-signals/bookmap",
  "/api/gold-signals/mt5",
];

function isPublicPage(pathname: string) {
  if (pathname === "/") return true;
  return PUBLIC_PAGE_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  );
}

function isPublicApi(pathname: string) {
  return PUBLIC_API_PREFIXES.some((p) => pathname === p || pathname.startsWith(p));
}

function isCronApi(pathname: string) {
  return (
    pathname.startsWith("/api/digest/") ||
    pathname.startsWith("/api/email/automation") ||
    pathname.startsWith("/api/email/send-digest") ||
    pathname.startsWith("/api/email/send-fortune") ||
    pathname.startsWith("/api/finance/automation") ||
    pathname.startsWith("/api/social/publish") ||
    pathname.startsWith("/api/fortune/daily") ||
    pathname.startsWith("/api/gold-signals/daily") ||
    pathname.startsWith("/api/btc-signals/daily") ||
    pathname.startsWith("/api/eth-signals/daily") ||
    pathname.startsWith("/api/hl-signals/daily") ||
    pathname.startsWith("/api/xau-signals/daily") ||
    pathname.startsWith("/api/signals/approvals/poll") ||
    pathname.startsWith("/api/system/backup") ||
    pathname.startsWith("/api/groktagon/autopilot")
  );
}

function continueWithPath(request: NextRequest) {
  const headers = new Headers(request.headers);
  headers.set("x-kc-pathname", request.nextUrl.pathname);
  return NextResponse.next({ request: { headers } });
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon") ||
    pathname === "/icon" ||
    pathname === "/apple-icon" ||
    pathname === "/manifest.webmanifest"
  ) {
    return NextResponse.next();
  }

  const sessions = await readLoginSessions((name) => request.cookies.get(name)?.value);

  if (isPublicPage(pathname)) {
    if (pathname === STAFF_LOGIN_PATH && sessions.staff) {
      return NextResponse.redirect(new URL(homePathForSpace("staff"), publicRequestOrigin(request)));
    }
    if (pathname === CUSTOMER_LOGIN_PATH && sessions.customer) {
      return NextResponse.redirect(new URL(homePathForSpace("customer"), publicRequestOrigin(request)));
    }
    return NextResponse.next();
  }

  if (pathname.startsWith("/api/") && (isPublicApi(pathname) || isCronApi(pathname))) {
    return NextResponse.next();
  }

  const session = pickLoginSession(pathname, sessions.staff, sessions.customer);

  if (!session) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const loginUrl = new URL(loginPathForSpace(loginSpaceForPath(pathname)), publicRequestOrigin(request));
    if (pathname.startsWith("/dashboard")) {
      loginUrl.searchParams.set("next", pathname);
    }
    return NextResponse.redirect(loginUrl);
  }

  if (pathname.startsWith("/dashboard") && !roleCanAccessPath(session.role, pathname)) {
    return NextResponse.redirect(
      new URL(homePathForSpace(loginSpaceForRole(session.role)), publicRequestOrigin(request)),
    );
  }

  return continueWithPath(request);
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/api/:path*",
    "/login",
    "/customer/login",
    "/privacy",
    "/signup",
  ],
};
