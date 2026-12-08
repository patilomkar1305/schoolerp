"use client";

import { useState, useRef, useEffect } from "react";
import { apiFetch, uploadAsset } from "@/lib/api";
import { BlogStatus } from "@/lib/enums";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";
import { ImageFrame } from "@/components/client/ImageFrame";
import { formatDate } from "@/lib/utils";
import { Plus, Pencil, Trash2, Loader2, Upload } from "lucide-react";

interface BlogRow {
  id: string;
  title: string;
  excerpt: string | null;
  content: string;
  coverImage: string | null;
  status: BlogStatus;
  createdAt: string;
}

const STATUS_STYLES: Record<BlogStatus, string> = {
  DRAFT: "bg-yellow-100 text-yellow-800",
  PUBLISHED: "bg-green-100 text-green-800",
  ARCHIVED: "bg-gray-100 text-gray-700",
};

export function BlogManager({ initialPosts, onRefresh }: { initialPosts: BlogRow[]; onRefresh?: () => void }) {
  const [posts, setPosts] = useState(initialPosts);
  useEffect(() => setPosts(initialPosts), [initialPosts]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<BlogRow | null>(null);

  function openCreate() {
    setEditingPost(null);
    setModalOpen(true);
  }

  function openEdit(post: BlogRow) {
    setEditingPost(post);
    setModalOpen(true);
  }

  function handleSuccess() {
    setModalOpen(false);
    setEditingPost(null);
    onRefresh?.();
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this blog post permanently?")) return;
    setPosts((prev) => prev.filter((p) => p.id !== id));
    await apiFetch(`/api/admin/blogs/${id}`, { method: "DELETE" });
    onRefresh?.();
  }

  return (
    <div>
      <div className="mb-4 flex justify-end">
        <Button onClick={openCreate}>
          <Plus className="mr-2 h-4 w-4" /> New Post
        </Button>
      </div>

      <div className="space-y-3">
        {posts.length === 0 ? (
          <p className="text-sm text-muted-foreground">No blog posts yet.</p>
        ) : (
          posts.map((post) => (
            <Card key={post.id}>
              <CardContent className="flex items-center gap-4 p-4">
                <ImageFrame src={post.coverImage} alt={post.title} ratio="square" fit="cover" className="h-16 w-16 shrink-0" />
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-medium text-primary">{post.title}</h3>
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_STYLES[post.status]}`}>
                      {post.status}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">{formatDate(post.createdAt)}</p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button onClick={() => openEdit(post)} title="Edit">
                    <Pencil className="h-4 w-4 text-muted-foreground hover:text-primary" />
                  </button>
                  <button onClick={() => handleDelete(post.id)} title="Delete">
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </button>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingPost ? "Edit Post" : "New Post"}>
        <BlogForm post={editingPost} onSuccess={handleSuccess} />
      </Modal>
    </div>
  );
}

function BlogForm({ post, onSuccess }: { post: BlogRow | null; onSuccess: () => void }) {
  const isEdit = !!post;
  const [title, setTitle] = useState(post?.title ?? "");
  const [excerpt, setExcerpt] = useState(post?.excerpt ?? "");
  const [content, setContent] = useState(post?.content ?? "");
  const [coverImage, setCoverImage] = useState(post?.coverImage ?? "");
  const [status, setStatus] = useState<BlogStatus>(post?.status ?? BlogStatus.DRAFT);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleCoverUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const { url } = await uploadAsset(file, "blogs");
      setCoverImage(url);
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const payload = { title, excerpt: excerpt || undefined, content, coverImage: coverImage || undefined, status };
      if (isEdit && post) {
        await apiFetch(`/api/admin/blogs/${post.id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch("/api/admin/blogs", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save post.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label htmlFor="blog-title">Title</Label>
        <Input id="blog-title" required value={title} onChange={(e) => setTitle(e.target.value)} />
      </div>

      <div>
        <Label>Cover Image</Label>
        <ImageFrame src={coverImage || null} alt="Cover" ratio="video" fit="cover" className="max-w-xs" />
        <input ref={inputRef} type="file" accept="image/*" onChange={handleCoverUpload} className="hidden" id="blog-cover-upload" />
        <Button type="button" size="sm" variant="outline" className="mt-2" disabled={uploading} onClick={() => inputRef.current?.click()}>
          {uploading ? <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" /> : <Upload className="mr-2 h-3.5 w-3.5" />}
          {coverImage ? "Replace" : "Upload"}
        </Button>
      </div>

      <div>
        <Label htmlFor="blog-excerpt">Excerpt</Label>
        <Textarea id="blog-excerpt" rows={2} value={excerpt} onChange={(e) => setExcerpt(e.target.value)} />
      </div>

      <div>
        <Label htmlFor="blog-content">Content</Label>
        <Textarea id="blog-content" required rows={8} value={content} onChange={(e) => setContent(e.target.value)} />
      </div>

      <div>
        <Label htmlFor="blog-status">Status</Label>
        <select
          id="blog-status"
          value={status}
          onChange={(e) => setStatus(e.target.value as BlogStatus)}
          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
        >
          {Object.values(BlogStatus).map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <Button type="submit" className="w-full" disabled={saving}>
        {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
        {isEdit ? "Save Changes" : "Create Post"}
      </Button>
    </form>
  );
}
