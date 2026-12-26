import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export const SESSION_COOKIE_NAME = "pf_owner_session";
const DEFAULT_TTL_SECONDS = 7200; // 2 hours
const JWT_ISSUER = "alexandria-portfolio-cms";
const JWT_AUDIENCE = "portfolio-owner";

export interface OwnerSessionPayload {
  sub: "owner";
  role: "admin";
  iat?: number;
  exp?: number;
}

function getSessionSecretKey(): Uint8Array {
  const secret = process.env.SESSION_SECRET ?? "";
  if (secret.length < 32) {
    throw new Error("SESSION_SECRET must be set and at least 32 characters long.");
  }
  return new TextEncoder().encode(secret);
}

export function getSessionTtlSeconds(): number {
  const parsed = Number(process.env.SESSION_TTL_SECONDS);
  if (Number.isFinite(parsed) && parsed >= 300 && parsed <= 86400) {
    return Math.floor(parsed);
  }
  return DEFAULT_TTL_SECONDS;
}

export async function verifyOwnerPassword(candidatePassword: string): Promise<boolean> {
  const hash = (process.env.ADMIN_PASSWORD_HASH ?? "").trim();
  if (!hash || !candidatePassword) {
    return false;
  }
  return bcrypt.compare(candidatePassword, hash);
}

export async function signOwnerSession(): Promise<string> {
  const key = getSessionSecretKey();
  const ttl = getSessionTtlSeconds();

  return new SignJWT({ role: "admin" })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setSubject("owner")
    .setIssuer(JWT_ISSUER)
    .setAudience(JWT_AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(`${ttl}s`)
    .sign(key);
}

export async function verifyOwnerSessionToken(
  token: string | undefined
): Promise<OwnerSessionPayload | null> {
  if (!token) return null;
  try {
    const key = getSessionSecretKey();
    const { payload } = await jwtVerify(token, key, {
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
      algorithms: ["HS256"],
    });
    if (payload.sub !== "owner" || payload.role !== "admin") {
      return null;
    }
    return {
      sub: "owner",
      role: "admin",
      iat: payload.iat,
      exp: payload.exp,
    };
  } catch {
    return null;
  }
}

export async function getOwnerSessionFromCookies(): Promise<OwnerSessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return verifyOwnerSessionToken(token);
}

export async function requireAdminSessionFromRequest(
  request: Request
): Promise<OwnerSessionPayload | null> {
  const cookieHeader = request.headers.get("cookie") ?? "";
  const token = parseCookieValue(cookieHeader, SESSION_COOKIE_NAME);
  return verifyOwnerSessionToken(token);
}

function parseCookieValue(cookieHeader: string, name: string): string | undefined {
  if (!cookieHeader) return undefined;
  const parts = cookieHeader.split(";");
  for (const part of parts) {
    const [rawKey, ...rest] = part.trim().split("=");
    if (rawKey === name) {
      return decodeURIComponent(rest.join("="));
    }
  }
  return undefined;
}

export function attachSessionCookie(response: NextResponse, token: string): void {
  const isProd = process.env.NODE_ENV === "production";
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: isProd,
    sameSite: "strict",
    path: "/",
    maxAge: getSessionTtlSeconds(),
  });
}

export function clearSessionCookie(response: NextResponse): void {
  const isProd = process.env.NODE_ENV === "production";
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    secure: isProd,
    sameSite: "strict",
    path: "/",
    maxAge: 0,
  });
}
