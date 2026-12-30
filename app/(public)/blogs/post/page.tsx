"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Calendar, User } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { ImageFrame } from "@/components/client/ImageFrame";
import { formatDate } from "@/lib/utils";

interface BlogPostDetail {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  coverImage: string | null;
  publishedAt: string | null;
  createdAt: string;
  authorName?: string | null;
}

function BlogPostContent() {
  const searchParams = useSearchParams();
  const slug = searchParams.get("slug");
  const [post, setPost] = useState<BlogPostDetail | null>(null);
  const [notFoundState, setNotFoundState] = useState(false);

  useEffect(() => {
    if (!slug) {
      setNotFoundState(true);
      return;
    }
    apiFetch<{ item: BlogPostDetail }>(`/api/public/blogs/${encodeURIComponent(slug)}`)
      .then((res) => setPost(res.item))
      .catch(() => setNotFoundState(true));
  }, [slug]);

  if (notFoundState) {
    return (
      <div className="container py-16 text-center">
        <p className="text-muted-foreground">Article not found.</p>
        <Link href="/blogs" className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-primary underline">
          <ArrowLeft className="h-4 w-4" /> Back to Blog
        </Link>
      </div>
    );
  }

  if (!post) {
    return <div className="container py-16 text-center text-sm text-muted-foreground">Loading article...</div>;
  }

  const displayDate = post.publishedAt ?? post.createdAt;

  return (
    <article className="container py-10 md:py-16">
      <div className="mx-auto max-w-3xl">
        <Link
          href="/blogs"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-primary"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Blog
        </Link>

        <header className="mt-6 space-y-4">
          <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-accent" />
              {formatDate(displayDate)}
            </span>
            {post.authorName && (
              <span className="inline-flex items-center gap-1.5">
                <User className="h-3.5 w-3.5 text-accent" />
                {post.authorName}
              </span>
            )}
          </div>

          <h1 className="font-display text-3xl font-bold tracking-tight text-primary sm:text-4xl">
            {post.title}
          </h1>

          {post.excerpt && (
            <p className="text-lg leading-relaxed text-muted-foreground">{post.excerpt}</p>
          )}
        </header>

        {post.coverImage && (
          <div className="mt-8">
            <ImageFrame
              src={post.coverImage}
              alt={post.title}
              ratio="video"
              fit="cover"
              priority
              sizes="(max-width: 768px) 100vw, 768px"
            />
          </div>
        )}

        <div className="mt-8 whitespace-pre-line border-t border-border pt-8 text-base leading-relaxed text-foreground">
          {post.content}
        </div>
      </div>
    </article>
  );
}

export default function BlogPostPage() {
  return (
    <Suspense fallback={<div className="container py-16 text-center text-sm text-muted-foreground">Loading...</div>}>
      <BlogPostContent />
    </Suspense>
  );
}
