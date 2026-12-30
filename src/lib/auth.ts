import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const SESSION_COOKIE = "gvs_session";
export const SESSION_DURATION_SECONDS = 60 * 60 * 8;

export type UserRole = "student" | "admin";

export type AuthSession = {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  expiresAt: number;
};

function getSessionSecret() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || Buffer.byteLength(secret) < 32) {
    throw new Error("SESSION_SECRET must be set to at least 32 characters.");
  }
  return secret;
}

function sign(payload: string) {
  return createHmac("sha256", getSessionSecret()).update(payload).digest("base64url");
}

export function createSessionToken(
  user: Omit<AuthSession, "expiresAt">
) {
  const payload = Buffer.from(
    JSON.stringify({ ...user, expiresAt: Math.floor(Date.now() / 1000) + SESSION_DURATION_SECONDS })
  ).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

function parseSessionToken(token: string): AuthSession | null {
  const [payload, signature, ...rest] = token.split(".");
  if (!payload || !signature || rest.length > 0 || payload.length > 2048) return null;

  const expectedSignature = Buffer.from(sign(payload), "base64url");
  const receivedSignature = Buffer.from(signature, "base64url");
  if (
    expectedSignature.length !== receivedSignature.length ||
    !timingSafeEqual(expectedSignature, receivedSignature)
  ) {
    return null;
  }

  try {
    const session = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as AuthSession;
    if (
      typeof session.id !== "string" ||
      typeof session.email !== "string" ||
      typeof session.name !== "string" ||
      (session.role !== "student" && session.role !== "admin") ||
      typeof session.expiresAt !== "number" ||
      session.expiresAt <= Math.floor(Date.now() / 1000)
    ) {
      return null;
    }
    return session;
  } catch {
    return null;
  }
}

export async function getAuthSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  return token ? parseSessionToken(token) : null;
}
