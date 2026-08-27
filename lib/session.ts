import { cookies } from "next/headers";
import crypto from "crypto";

const COOKIE_NAME = "pumsa_session";

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s) throw new Error("Missing SESSION_SECRET environment variable");
  return s;
}

function sign(value: string): string {
  const hmac = crypto.createHmac("sha256", secret()).update(value).digest("hex");
  return `${value}.${hmac}`;
}

function unsign(signed: string): string | null {
  const idx = signed.lastIndexOf(".");
  if (idx === -1) return null;
  const value = signed.slice(0, idx);
  const sig = signed.slice(idx + 1);
  const expected = crypto.createHmac("sha256", secret()).update(value).digest("hex");
  if (sig.length !== expected.length) return null;
  const ok = crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
  return ok ? value : null;
}

export interface SessionData {
  userId: string;
  code: string;
  isAdmin: boolean;
}

export async function createSession(data: SessionData) {
  const payload = JSON.stringify(data);
  const b64 = Buffer.from(payload).toString("base64url");
  const signed = sign(b64);
  const store = await cookies();
  store.set(COOKIE_NAME, signed, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30, // 30 days
  });
}

export async function getSession(): Promise<SessionData | null> {
  const store = await cookies();
  const raw = store.get(COOKIE_NAME)?.value;
  if (!raw) return null;
  const b64 = unsign(raw);
  if (!b64) return null;
  try {
    const payload = Buffer.from(b64, "base64url").toString("utf8");
    return JSON.parse(payload) as SessionData;
  } catch {
    return null;
  }
}

export async function destroySession() {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}
