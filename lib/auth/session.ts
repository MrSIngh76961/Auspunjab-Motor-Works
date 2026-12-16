import "server-only";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

export type Role = "customer" | "admin";
export type AdminRole = "super_admin" | "workshop_manager" | "service_staff";

export type SessionPayload = {
  userId: string;
  role: Role;
  adminRole?: AdminRole;
};

export const COOKIE_NAME = "session";
const secretKey = process.env.SESSION_SECRET;
const encodedKey = new TextEncoder().encode(secretKey);

export async function encrypt(payload: SessionPayload, expiresIn: string) {
  return new SignJWT(payload).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime(expiresIn).sign(encodedKey);
}

export async function decrypt(session?: string) {
  if (!session) return null;
  try {
    const { payload } = await jwtVerify(session, encodedKey, { algorithms: ["HS256"] });
    return payload as unknown as SessionPayload;
  } catch {
    return null;
  }
}

export async function createSession(userId: string, role: Role, remember: boolean, adminRole?: AdminRole) {
  const session = await encrypt(adminRole ? { userId, role, adminRole } : { userId, role }, remember ? "30d" : "1d");
  const cookieStore = await cookies();

  cookieStore.set(COOKIE_NAME, session, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    // Omitting `expires` for a non-remembered session makes it a browser-session
    // cookie (cleared on browser close); the JWT's own 1d exp still caps it server-side.
    ...(remember ? { expires: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) } : {})
  });
}

export async function getSessionPayload() {
  const cookieStore = await cookies();
  return decrypt(cookieStore.get(COOKIE_NAME)?.value);
}

export async function deleteSession() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}
