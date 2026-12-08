"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { BlogStatus } from "@/lib/enums";
import { BlogManager } from "@/components/admin/BlogManager";

interface BlogRow {
  id: string;
  title: string;
  excerpt: string | null;
  content: string;
  coverImage: string | null;
  status: BlogStatus;
  createdAt: string;
}

export default function AdminBlogsPage() {
  const [posts, setPosts] = useState<BlogRow[]>([]);

  const load = useCallback(() => {
    apiFetch<{ items: BlogRow[] }>("/api/admin/blogs")
      .then((res) => setPosts(res.items))
      .catch(() => {});
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div>
      <h1 className="font-display text-2xl font-bold text-primary">Blog Posts</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Write, edit, and publish news articles to the public Blog page.
      </p>

      <div className="mt-6">
        <BlogManager initialPosts={posts} onRefresh={load} />
      </div>
    </div>
  );
}
