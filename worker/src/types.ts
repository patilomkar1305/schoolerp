import type { Context } from "hono";

export interface Bindings {
  DB: D1Database;
  BUCKET: R2Bucket;
  JWT_SECRET: string;
  CORS_ORIGIN?: string;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: "ADMIN_STAFF";
}

export interface Variables {
  user: AuthUser;
}

export type AppContext = Context<{ Bindings: Bindings; Variables: Variables }>;
