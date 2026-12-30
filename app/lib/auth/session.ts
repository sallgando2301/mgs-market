
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

const secret = process.env.ADMIN_SESSION_SECRET;

if (!secret || secret.length < 32) {
  throw new Error(
    "ADMIN_SESSION_SECRET doit contenir au moins 32 caractères."
  );
}

const key = new TextEncoder().encode(secret);

const COOKIE_NAME = "mgs_admin_session";

export async function createAdminSession() {
  const token = await new SignJWT({ role: "admin" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("8h")
    .sign(key);

  const cookieStore = await cookies();

  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 8 * 60 * 60,
  });
}

export async function verifyAdminSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;

  if (!token) return false;

  try {
    const { payload } = await jwtVerify(token, key);

    return payload.role === "admin";
  } catch {
    return false;
  }
}

export async function deleteAdminSession() {
  const cookieStore = await cookies();

  cookieStore.delete(COOKIE_NAME);
}
