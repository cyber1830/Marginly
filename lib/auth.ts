import { createHmac, timingSafeEqual } from "crypto";

export type Session = {
  email: string;
  role: "owner" | "manager" | "staff";
  plan: "benchmark" | "early_access" | "workspace";
  exp: number;
};

const secret =
  process.env.SESSION_SECRET || "marginly-development-secret-change-before-production";

function signature(value: string) {
  return createHmac("sha256", secret).update(value).digest("base64url");
}

export function createSessionToken(session: Omit<Session, "exp">) {
  const payload = Buffer.from(
    JSON.stringify({ ...session, exp: Date.now() + 1000 * 60 * 60 * 24 * 7 }),
  ).toString("base64url");
  return `${payload}.${signature(payload)}`;
}

export function getSession(request: Request): Session | null {
  const cookie = request.headers
    .get("cookie")
    ?.split(";")
    .map((value) => value.trim())
    .find((value) => value.startsWith("marginly_demo_session="));
  const token = cookie?.split("=").slice(1).join("=");
  if (!token) return null;

  const [payload, providedSignature] = token.split(".");
  if (!payload || !providedSignature) return null;
  const expectedSignature = signature(payload);
  const providedBuffer = Buffer.from(providedSignature);
  const expectedBuffer = Buffer.from(expectedSignature);
  if (
    providedBuffer.length !== expectedBuffer.length ||
    !timingSafeEqual(providedBuffer, expectedBuffer)
  )
    return null;

  try {
    const session = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8"),
    ) as Session;
    if (!session.email || !session.exp || session.exp < Date.now()) return null;
    if (!["owner", "manager", "staff"].includes(session.role)) return null;
    return session;
  } catch {
    return null;
  }
}

export function hasDemoSession(request: Request) {
  return getSession(request) !== null;
}

export function hasRole(request: Request, allowed: Session["role"][]) {
  const session = getSession(request);
  return session !== null && allowed.includes(session.role);
}

export function hasPlan(request: Request, allowed: Session["plan"][]) {
  const session = getSession(request);
  return session !== null && allowed.includes(session.plan);
}
