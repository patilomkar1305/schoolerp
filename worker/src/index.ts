import { Hono } from "hono";
import { cors } from "hono/cors";
import type { Bindings, Variables } from "./types";
import { authRoutes } from "./routes/auth";
import { storageRoutes } from "./routes/storage";
import { publicRoutes } from "./routes/public";
import { adminCoreRoutes } from "./routes/admin-core";
import { adminAcademicsRoutes } from "./routes/admin-academics";
import { ensureAcademicYearSchema } from "./lib/schema";

const app = new Hono<{ Bindings: Bindings; Variables: Variables }>();

app.use("/api/*", async (c, next) => {
  await ensureAcademicYearSchema(c.env.DB);
  await next();
});

app.use(
  "/api/*",
  cors({
    origin: (origin, c) => {
      const configured = c.env.CORS_ORIGIN || "*";
      if (configured === "*") return origin || "*";
      const allowed = configured.split(",").map((s: string) => s.trim());
      return origin && allowed.includes(origin) ? origin : allowed[0];
    },
    allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowHeaders: ["Content-Type", "Authorization"],
    maxAge: 86400,
  })
);

app.get("/api/health", (c) => c.json({ ok: true, service: "school-erp-api" }));

app.route("/api/auth", authRoutes);
app.route("/api", storageRoutes);
app.route("/api/public", publicRoutes);
app.route("/api/admin", adminCoreRoutes);
app.route("/api/admin", adminAcademicsRoutes);

export default app;
