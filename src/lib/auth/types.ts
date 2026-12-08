export type UserRole = "owner" | "admin" | "sales" | "finance" | "personal" | "viewer" | "customer";

/** Which login page issued the session. Staff and customers do not share a login. */
export type LoginSpace = "staff" | "customer";

export type AuthModule =
  | "overview"
  | "todos"
  | "assistant"
  | "fortune"
  | "finance"
  | "crm"
  | "conversations"
  | "reminders"
  | "email"
  | "whatsapp"
  | "automation"
  | "social"
  | "market"
  | "team"
  | "settings"
  | "account"
  | "ops"
  | "knowledge"
  | "solana"
  | "teamOffice"
  | "expenses";

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  password_hash: string;
  is_active: boolean;
  created_at: string;
}

export interface AuthUserPublic {
  id: string;
  email: string;
  name: string;
  role: UserRole;
}

export interface AuthData {
  users: AuthUser[];
}

export interface SessionPayload {
  sub: string;
  role: UserRole;
  email: string;
  name: string;
  exp: number;
  /** Present on sessions issued after the staff/customer login split. */
  space?: LoginSpace;
}

/** Staff and owner sessions. */
export const SESSION_COOKIE = "sf_session";

/** Customer sessions. A different cookie from the staff session. */
export const CUSTOMER_SESSION_COOKIE = "kc_customer_session";
