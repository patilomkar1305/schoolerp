import type { MiddlewareHandler } from "hono";
import type { AuthUser, Bindings, Variables } from "../types";

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function toBase64Url(input: Uint8Array | string): string {
  const bytes = typeof input === "string" ? encoder.encode(input) : input;
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(input: string): Uint8Array {
  const padded = input.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((input.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function getKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

export async function signJwt(user: AuthUser, secret: string, ttlSeconds = 60 * 60 * 8): Promise<string> {
  const header = toBase64Url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = toBase64Url(
    JSON.stringify({
      ...user,
      exp: Math.floor(Date.now() / 1000) + ttlSeconds,
    })
  );
  const data = `${header}.${payload}`;
  const key = await getKey(secret);
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(data));
  return `${data}.${toBase64Url(new Uint8Array(sig))}`;
}

export async function verifyJwt(token: string, secret: string): Promise<AuthUser | null> {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [header, payload, signature] = parts;
  const key = await getKey(secret);
  const valid = await crypto.subtle.verify(
    "HMAC",
    key,
    fromBase64Url(signature),
    encoder.encode(`${header}.${payload}`)
  );
  if (!valid) return null;

  try {
    const parsed = JSON.parse(decoder.decode(fromBase64Url(payload))) as AuthUser & { exp?: number };
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) return null;
    if (parsed.role !== "ADMIN_STAFF") return null;
    return { id: parsed.id, name: parsed.name, email: parsed.email, role: parsed.role };
  } catch {
    return null;
  }
}

export const authMiddleware: MiddlewareHandler<{ Bindings: Bindings; Variables: Variables }> = async (c, next) => {
  const authHeader = c.req.header("Authorization");
  const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7).trim() : null;
  if (!token) {
    return c.json({ error: "Unauthorized" }, 401);
  }
  const secret = c.env.JWT_SECRET || "dev-secret-change-me";
  const user = await verifyJwt(token, secret);
  if (!user) {
    return c.json({ error: "Unauthorized" }, 401);
  }
  const dbUser = await c.env.DB.prepare(
    "SELECT id, name, email, role, isActive, deletedAt FROM users WHERE id = ? LIMIT 1"
  )
    .bind(user.id)
    .first<{ id: string; name: string; email: string; role: string; isActive: number; deletedAt: string | null }>();

  if (!dbUser || !dbUser.isActive || dbUser.deletedAt || dbUser.role !== "ADMIN_STAFF") {
    return c.json({ error: "Unauthorized" }, 401);
  }

  c.set("user", { id: dbUser.id, name: dbUser.name, email: dbUser.email, role: "ADMIN_STAFF" });
  await next();
};
