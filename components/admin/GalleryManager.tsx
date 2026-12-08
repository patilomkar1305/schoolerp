"use client";

import { useEffect, useState, useRef } from "react";
import { apiFetch, uploadAsset } from "@/lib/api";
import { ImageFrame } from "@/components/client/ImageFrame";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Upload, Trash2 } from "lucide-react";

interface GalleryItem {
  id: string;
  title: string;
  category: string;
  imageUrl: string;
}

// paste dynamic category options here (could be sourced from CmsContent key: gallery.categories)
const CATEGORIES = ["Infrastructure", "Events", "Awards", "Sports", "Academics"];

export function GalleryManager() {
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    apiFetch<{ items: GalleryItem[] }>("/api/admin/cms/gallery")
      .then((data) => setItems(data.items))
      .finally(() => setLoading(false));
  }, []);

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!title.trim()) {
      setError("Enter a title before uploading.");
      return;
    }

    setUploading(true);
    setError(null);
    try {
      const { url } = await uploadAsset(file, "gallery");
      const record = await apiFetch<{ id: string }>("/api/admin/cms/gallery", {
        method: "POST",
        body: JSON.stringify({ title, category, imageUrl: url }),
      });
      setItems((prev) => [{ id: record.id, title, category, imageUrl: url }, ...prev]);
      setTitle("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  async function handleDelete(id: string) {
    setItems((prev) => prev.filter((item) => item.id !== id));
    await apiFetch(`/api/admin/cms/gallery/${id}`, { method: "DELETE" });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end gap-3 rounded-lg border border-dashed border-border p-4">
        <div>
          <Label htmlFor="gallery-title">Title</Label>
          <Input id="gallery-title" value={title} onChange={(e) => setTitle(e.target.value)} className="w-56" />
        </div>
        <div>
          <Label htmlFor="gallery-category">Category</Label>
          <select
            id="gallery-category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="flex h-10 w-40 rounded-md border border-input bg-background px-3 py-2 text-sm"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <input ref={inputRef} type="file" accept="image/*" onChange={handleUpload} className="hidden" id="gallery-upload" />
        <Button variant="outline" disabled={uploading} onClick={() => inputRef.current?.click()}>
          {uploading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
          Upload Image
        </Button>
        {error && <p className="w-full text-xs text-destructive">{error}</p>}
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading gallery…</p>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {items.map((item) => (
            <div key={item.id} className="group relative">
              <ImageFrame src={item.imageUrl} alt={item.title} ratio="square" fit="cover" />
              <button
                onClick={() => handleDelete(item.id)}
                className="absolute right-2 top-2 rounded-full bg-destructive p-1.5 text-destructive-foreground opacity-0 transition-opacity group-hover:opacity-100"
                title="Delete"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
              <p className="mt-1 truncate text-xs text-muted-foreground">{item.title}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
