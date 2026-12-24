"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import { environment } from "@/src/lib/config/environment";
import type { PhotoFile } from "@/src/lib/photo";

type PhotoImageProps = {
  files: PhotoFile[];
  /** Leave out when the name of the dish is beside the photo. */
  alt?: string;
  /** How wide the photo is shown, so the browser loads no more than it needs. */
  sizes: string;
  className?: string;
  style?: CSSProperties;
  /** Cut-outs are shown whole; other photos fill their box. */
  fit?: "cover" | "contain";
  /** For photos visible as soon as the page opens. */
  eager?: boolean;
  /** Shown instead when the photo cannot be loaded. */
  fallback: ReactNode;
};

/** An uploaded photo in the size the browser needs, never as a broken image. */
export function PhotoImage({ files, alt = "", sizes, className = "", style, fit = "cover", eager = false, fallback }: PhotoImageProps) {
  const smallest = files[0]?.url;
  const [failed, setFailed] = useState<string>();
  if (!smallest || failed === smallest) return fallback;

  const base = (environment.apiBaseUrl ?? "").replace(/\/+$/, "");
  const largest = files[files.length - 1];
  return (
    // The API already serves several sizes.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      // It may have failed before this code was running, and then says nothing.
      ref={(image) => {
        if (image?.complete && image.naturalWidth === 0 && image.currentSrc) setFailed(smallest);
      }}
      onError={() => setFailed(smallest)}
      sizes={sizes}
      srcSet={files.map((file) => `${base}${file.url} ${file.width}w`).join(", ")}
      src={`${base}${smallest}`}
      width={largest.width}
      height={largest.height}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      draggable={false}
      className={`${fit === "cover" ? "object-cover" : "object-contain"} ${className}`}
      style={style}
    />
  );
}
