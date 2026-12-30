"use client";

import { useState } from "react";
import { apiFetch, getStoredAcademicYear } from "@/lib/api";
import { academicYearOf } from "@/lib/academic-year";
import { NoticeAudience } from "@/lib/enums";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { formatDate } from "@/lib/utils";
import { Loader2, Plus, Trash2 } from "lucide-react";

interface NoticeRow {
  id: string;
  title: string;
  content: string;
  audience: NoticeAudience;
  isPublished: boolean;
  createdAt: string;
}

export function NoticeManager({ initialNotices }: { initialNotices: NoticeRow[] }) {
  const [notices, setNotices] = useState(initialNotices);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [audience, setAudience] = useState<NoticeAudience>(NoticeAudience.ALL);
  const [creating, setCreating] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setCreating(true);
    try {
      const academicYear = getStoredAcademicYear(academicYearOf());
      const res = await apiFetch<{ id: string }>("/api/admin/notices", {
        method: "POST",
        body: JSON.stringify({ title, content, audience, academicYear }),
      });
      setNotices((prev) => [
        {
          id: res.id,
          title,
          content,
          audience,
          isPublished: false,
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
      setTitle("");
      setContent("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create notice.");
    } finally {
      setCreating(false);
    }
  }

  async function handleToggle(id: string, current: boolean) {
    setTogglingId(id);
    try {
      await apiFetch(`/api/admin/notices/${id}/publish`, {
        method: "PATCH",
        body: JSON.stringify({ isPublished: !current }),
      });
      setNotices((prev) => prev.map((n) => (n.id === id ? { ...n, isPublished: !current } : n)));
    } finally {
      setTogglingId(null);
    }
  }

  async function handleDelete(id: string) {
    setNotices((prev) => prev.filter((n) => n.id !== id));
    await apiFetch(`/api/admin/notices/${id}`, { method: "DELETE" });
  }

  return (
    <div className="space-y-8">
      <Card>
        <CardContent className="p-5">
          <form onSubmit={handleCreate} className="space-y-4">
            <div>
              <Label htmlFor="notice-title">Title</Label>
              <Input id="notice-title" required value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="notice-content">Content</Label>
              <Textarea id="notice-content" required rows={3} value={content} onChange={(e) => setContent(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="notice-audience">Audience</Label>
              <select
                id="notice-audience"
                value={audience}
                onChange={(e) => setAudience(e.target.value as NoticeAudience)}
                className="flex h-10 w-48 rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                {Object.values(NoticeAudience).map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button type="submit" disabled={creating}>
              {creating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Plus className="mr-2 h-4 w-4" />}
              Create Notice
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="space-y-3">
        {notices.length === 0 ? (
          <p className="text-sm text-muted-foreground">No notices created yet.</p>
        ) : (
          notices.map((notice) => (
            <Card key={notice.id}>
              <CardContent className="flex items-start justify-between gap-4 p-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-medium text-primary">{notice.title}</h3>
                    <span className="rounded-full bg-secondary px-2 py-0.5 text-xs text-muted-foreground">
                      {notice.audience}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{notice.content}</p>
                  <span className="mt-1 block text-xs text-muted-foreground">{formatDate(notice.createdAt)}</span>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  {/* "Publish to Website" toggle — this is the live control described in the spec */}
                  <label className="flex items-center gap-2 text-xs">
                    <span className={notice.isPublished ? "text-accent" : "text-muted-foreground"}>
                      {notice.isPublished ? "Published" : "Draft"}
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={notice.isPublished}
                      disabled={togglingId === notice.id}
                      onClick={() => handleToggle(notice.id, notice.isPublished)}
                      className={`relative h-5 w-9 rounded-full transition-colors ${
                        notice.isPublished ? "bg-accent" : "bg-muted"
                      }`}
                    >
                      <span
                        className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-transform ${
                          notice.isPublished ? "translate-x-4" : "translate-x-0.5"
                        }`}
                      />
                    </button>
                  </label>
                  <Button size="icon" variant="ghost" onClick={() => handleDelete(notice.id)}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
