import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

const COOKIE = "admin";
const DAYS = 14;

const password = () => process.env.ADMIN_PASSWORD ?? "";
const secret = () => process.env.SESSION_SECRET ?? "";

export const adminReady = () => password().length >= 12 && secret().length >= 32;

// The password is part of the signature, so changing it signs every device out.
const sign = (v: string) => createHmac("sha256", `${secret()}:${password()}`).update(v).digest();
const same = (a: Buffer, b: Buffer) => a.length === b.length && timingSafeEqual(a, b);

export const passwordMatches = (given: string) =>
  adminReady() && same(sign(`password:${given}`), sign(`password:${password()}`));

export async function startSession() {
  const expires = String(Date.now() + DAYS * 86_400_000);
  (await cookies()).set(COOKIE, `${expires}.${sign(expires).toString("base64url")}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/admin",
    maxAge: DAYS * 86_400,
  });
}

export async function endSession() {
  (await cookies()).delete({ name: COOKIE, path: "/admin" });
}

export async function isAdmin() {
  if (!adminReady()) return false;
  const [expires, mac] = ((await cookies()).get(COOKIE)?.value ?? "").split(".");
  if (!expires || !mac || !(Number(expires) > Date.now())) return false;
  return same(Buffer.from(mac, "base64url"), sign(expires));
}

export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin/login");
}

/** Identifies a visitor for rate limiting without storing the address itself. */
export async function visitorKey() {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || "unknown";
  return createHash("sha256").update(`${secret()}:${ip}`).digest("base64url").slice(0, 22);
}
