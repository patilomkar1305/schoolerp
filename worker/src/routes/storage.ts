import { Hono } from "hono";
import type { Bindings, Variables } from "../types";
import { authMiddleware } from "../lib/auth";
import { createId } from "../lib/utils";

export const storageRoutes = new Hono<{ Bindings: Bindings; Variables: Variables }>();

const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp", "image/avif", "application/pdf"]);
const MAX_BYTES = 8 * 1024 * 1024;

storageRoutes.get("/files/*", async (c) => {
  const prefix = "/api/files/";
  const path = c.req.path;
  const key = path.startsWith(prefix) ? decodeURIComponent(path.slice(prefix.length)) : "";
  if (!key) return c.notFound();

  const obj = await c.env.BUCKET.get(key);
  if (!obj) return c.notFound();

  const headers = new Headers();
  obj.writeHttpMetadata(headers);
  headers.set("etag", obj.httpEtag);
  if (!headers.has("cache-control")) {
    headers.set("cache-control", "public, max-age=31536000, immutable");
  }

  return new Response(obj.body, { headers });
});

storageRoutes.post("/admin/upload", authMiddleware, async (c) => {
  const formData = await c.req.formData();
  const file = formData.get("file") as File | null;
  const folder = String(formData.get("folder") || "uploads").replace(/[^a-zA-Z0-9_-]/g, "");

  if (!file) return c.json({ error: "No file provided." }, 400);
  if (!ALLOWED_MIME.has(file.type)) {
    return c.json({ error: "Unsupported file type." }, 400);
  }
  if (file.size > MAX_BYTES) {
    return c.json({ error: "File too large. Maximum size is 8MB." }, 400);
  }

  const ext = file.name.split(".").pop()?.replace(/[^a-zA-Z0-9]/g, "") || "bin";
  const key = `${folder}/${createId("file")}.${ext}`;

  await c.env.BUCKET.put(key, await file.arrayBuffer(), {
    httpMetadata: { contentType: file.type },
  });

  return c.json({ url: `/api/files/${key}`, key });
});
