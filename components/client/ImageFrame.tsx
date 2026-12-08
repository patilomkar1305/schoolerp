import Image from "next/image";
import { cn } from "@/lib/utils";
import { resolveAssetUrl } from "@/lib/api";
import { ImageOff } from "lucide-react";

type AspectRatio = "square" | "video" | "portrait" | "wide" | "auto";

const ASPECT_CLASS: Record<AspectRatio, string> = {
  square: "aspect-square",
  video: "aspect-video",
  portrait: "aspect-[3/4]",
  wide: "aspect-[21/9]",
  auto: "", // caller supplies a fixed-height wrapper when using "auto"
};

interface ImageFrameProps {
  src?: string | null;
  alt: string;
  ratio?: AspectRatio;
  /** "cover" crops to fill (galleries, hero banners); "contain" shows full image (certificates, logos) */
  fit?: "cover" | "contain";
  className?: string;
  priority?: boolean;
  sizes?: string;
}

/**
 * ImageFrame — the ONLY way images should be rendered on the client-side site.
 *
 * Guarantees:
 *  - A defined aspect-ratio wrapper so surrounding layout never shifts or breaks,
 *    regardless of the uploaded image's native dimensions.
 *  - object-cover / object-contain so images never stretch or distort.
 *  - A graceful placeholder when no image is set (common for freshly-added CMS rows).
 */
export function ImageFrame({
  src,
  alt,
  ratio = "video",
  fit = "cover",
  className,
  priority = false,
  sizes = "(max-width: 768px) 100vw, 50vw",
}: ImageFrameProps) {
  const resolvedSrc = resolveAssetUrl(src);
  return (
    <div className={cn("img-frame rounded-lg", ASPECT_CLASS[ratio], className)}>
      {resolvedSrc ? (
        <Image
          src={resolvedSrc}
          alt={alt}
          fill
          priority={priority}
          sizes={sizes}
          className={cn(
            fit === "cover" ? "object-cover" : "object-contain",
            "transition-transform duration-500"
          )}
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-muted-foreground">
          <ImageOff className="h-8 w-8" strokeWidth={1.5} />
          <span className="text-xs">No image uploaded</span>
        </div>
      )}
    </div>
  );
}
