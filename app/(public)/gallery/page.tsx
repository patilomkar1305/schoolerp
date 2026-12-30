"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { ImageFrame } from "@/components/client/ImageFrame";

interface GalleryItem {
  id: string;
  title: string;
  imageUrl: string;
  category: string;
}

export default function GalleryPage() {
  const [highlights, setHighlights] = useState<GalleryItem[]>([]);

  useEffect(() => {
    apiFetch<{ items: GalleryItem[] }>("/api/public/gallery")
      .then((res) => setHighlights(res.items))
      .catch(() => {});
  }, []);

  return (
    <div className="container py-10 md:py-16">
      <div className="mb-8 text-center md:mb-10">
        <span className="text-sm font-semibold uppercase tracking-wide text-accent">Highlights</span>
        <h1 className="mt-2 font-display text-2xl font-bold text-primary sm:text-3xl">Gallery</h1>
        <p className="mt-2 text-muted-foreground">Infrastructure, events, and awards from around campus.</p>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {highlights.length === 0 ? (
          <p className="col-span-full text-center text-muted-foreground">
            Gallery images will appear here once uploaded from the CMS panel.
          </p>
        ) : (
          highlights.map((item) => (
            <div key={item.id} className="group">
              <ImageFrame
                src={item.imageUrl}
                alt={item.title}
                ratio="square"
                fit="cover"
                className="transition-transform duration-300 group-hover:scale-[1.02]"
              />
              <div className="mt-2">
                <p className="truncate text-sm font-medium text-primary">{item.title}</p>
                <p className="text-xs uppercase tracking-wide text-muted-foreground">{item.category}</p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
