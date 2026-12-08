export const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8787").replace(/\/$/, "");

const TOKEN_STORAGE_KEY = "school_erp_token";
const YEAR_STORAGE_KEY = "school_erp_academic_year";

export function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setAuthToken(token: string): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(TOKEN_STORAGE_KEY, token);
}

export function clearAuthToken(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(TOKEN_STORAGE_KEY);
}

export function getStoredAcademicYear(fallback: string): string {
  if (typeof window === "undefined") return fallback;
  return localStorage.getItem(YEAR_STORAGE_KEY) || fallback;
}

export function setStoredAcademicYear(year: string): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(YEAR_STORAGE_KEY, year);
}

export function resolveAssetUrl(url?: string | null): string | null {
  if (!url) return null;
  if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("data:") || url.startsWith("blob:")) {
    return url;
  }
  if (url.startsWith("/api/")) {
    return `${API_BASE_URL}${url}`;
  }
  return url;
}

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getAuthToken();
  const headers = new Headers(options.headers);
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  if (options.body && !(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (res.status === 401 && typeof window !== "undefined" && window.location.pathname.startsWith("/admin")) {
    clearAuthToken();
    window.location.href = "/login/";
    throw new Error("Unauthorized");
  }

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error((data && typeof data.error === "string" && data.error) || `Request failed (${res.status})`);
  }

  return data as T;
}

export async function uploadAsset(file: File, folder = "uploads"): Promise<{ url: string }> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("folder", folder);
  return apiFetch<{ url: string }>("/api/admin/upload", {
    method: "POST",
    body: formData,
  });
}

export interface CmsEntry {
  id: string;
  key: string;
  section: string;
  type: "TEXT" | "RICH_TEXT" | "IMAGE" | "BANNER" | "JSON";
  label: string;
  textValue: string | null;
  imageUrl: string | null;
  jsonValue: unknown;
}

export function cmsText(items: CmsEntry[], key: string): string {
  return items.find((c) => c.key === key)?.textValue ?? "";
}

export function cmsImage(items: CmsEntry[], key: string): string | null {
  return resolveAssetUrl(items.find((c) => c.key === key)?.imageUrl ?? null);
}

export function cmsJson<T = Record<string, unknown>>(items: CmsEntry[], key: string): T[] {
  const val = items.find((c) => c.key === key)?.jsonValue;
  return Array.isArray(val) ? (val as T[]) : [];
}
