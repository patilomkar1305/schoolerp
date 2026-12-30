"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { ImageFrame } from "@/components/client/ImageFrame";
import { formatDate } from "@/lib/utils";

interface BlogPostItem {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  coverImage: string | null;
  publishedAt: string | null;
  createdAt: string;
}

export default function BlogsPage() {
  const [posts, setPosts] = useState<BlogPostItem[]>([]);

  useEffect(() => {
    apiFetch<{ items: BlogPostItem[] }>("/api/public/blogs")
      .then((res) => setPosts(res.items))
      .catch(() => {});
  }, []);

  return (
    <div className="container py-10 md:py-16">
      <div className="mb-8 text-center md:mb-10">
        <span className="text-sm font-semibold uppercase tracking-wide text-accent">News</span>
        <h1 className="mt-2 font-display text-2xl font-bold text-primary sm:text-3xl">Blog</h1>
      </div>

      <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
        {posts.length === 0 ? (
          <p className="col-span-full text-center text-muted-foreground">No articles published yet.</p>
        ) : (
          posts.map((post) => (
            <Link key={post.id} href={`/blogs/post?slug=${encodeURIComponent(post.slug)}`} className="group">
              <ImageFrame src={post.coverImage} alt={post.title} ratio="video" fit="cover" />
              <div className="mt-3">
                <h3 className="font-medium text-primary group-hover:underline">{post.title}</h3>
                {post.excerpt && (
                  <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{post.excerpt}</p>
                )}
                <span className="mt-2 block text-xs text-muted-foreground">
                  {post.publishedAt ? formatDate(post.publishedAt) : formatDate(post.createdAt)}
                </span>
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}
