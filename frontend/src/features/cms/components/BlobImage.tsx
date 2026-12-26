"use client";

import { useCallback } from "react";

/** A photo that is not saved yet. */
export function BlobImage({ blob, alt = "", className }: { blob: Blob; alt?: string; className: string }) {
  const show = useCallback(
    (image: HTMLImageElement | null) => {
      if (!image) return;
      const url = URL.createObjectURL(blob);
      image.src = url;
      return () => URL.revokeObjectURL(url);
    },
    [blob],
  );
  // eslint-disable-next-line @next/next/no-img-element
  return <img ref={show} alt={alt} className={className} />;
}
