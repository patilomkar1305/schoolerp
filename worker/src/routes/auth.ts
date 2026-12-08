import { Hono } from "hono";
import bcrypt from "bcryptjs";
import { z } from "zod";
import type { Bindings, Variables } from "../types";
import { authMiddleware, signJwt } from "../lib/auth";

export const authRoutes = new Hono<{ Bindings: Bindings; Variables: Variables }>();

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

authRoutes.post("/login", async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: "Incorrect credentials." }, 401);
  }

  const email = parsed.data.email.toLowerCase().trim();
  const user = await c.env.DB.prepare(
    "SELECT id, name, email, passwordHash, role, isActive, deletedAt FROM users WHERE email = ? LIMIT 1"
  )
    .bind(email)
    .first<{
      id: string;
      name: string;
      email: string;
      passwordHash: string;
      role: string;
      isActive: number;
      deletedAt: string | null;
    }>();

  if (!user || !user.isActive || user.deletedAt || user.role !== "ADMIN_STAFF") {
    return c.json({ error: "Incorrect credentials." }, 401);
  }

  const ok = await bcrypt.compare(parsed.data.password, user.passwordHash);
  if (!ok) {
    return c.json({ error: "Incorrect credentials." }, 401);
  }

  const secret = c.env.JWT_SECRET || "dev-secret-change-me";
  const authUser = { id: user.id, name: user.name, email: user.email, role: "ADMIN_STAFF" as const };
  const token = await signJwt(authUser, secret);

  return c.json({ token, user: authUser });
});

authRoutes.get("/me", authMiddleware, (c) => {
  return c.json({ user: c.get("user") });
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8, "New password must be at least 8 characters"),
});

authRoutes.post("/change-password", authMiddleware, async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = changePasswordSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, 400);
  }

  const authUser = c.get("user");
  const row = await c.env.DB.prepare("SELECT passwordHash FROM users WHERE id = ? LIMIT 1")
    .bind(authUser.id)
    .first<{ passwordHash: string }>();

  if (!row) return c.json({ error: "User not found" }, 404);

  const valid = await bcrypt.compare(parsed.data.currentPassword, row.passwordHash);
  if (!valid) return c.json({ error: "Current password is incorrect." }, 400);

  const nextHash = await bcrypt.hash(parsed.data.newPassword, 10);
  await c.env.DB.prepare("UPDATE users SET passwordHash = ?, updatedAt = datetime('now') WHERE id = ?")
    .bind(nextHash, authUser.id)
    .run();

  return c.json({ ok: true });
});
