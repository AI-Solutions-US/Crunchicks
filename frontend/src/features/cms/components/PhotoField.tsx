"use client";

import { useCallback, useRef, useState, type ReactNode } from "react";
import { Button } from "@/src/components/ui/Button";
import { PhotoError, preparePhoto, type PreparedPhoto } from "../preparePhoto";
import { cmsErrorText } from "./cmsErrorText";

/** A photo that is not saved yet. */
export function BlobImage({ blob, className }: { blob: Blob; className: string }) {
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
  return <img ref={show} alt="" className={className} />;
}

/** Chooses, drops, and previews one photo. It saves nothing. */
export function PhotoField({
  name,
  chosen,
  onChange,
  onReading,
  placeholder,
  replaces = false,
  disabled = false,
  hint = "Use a sharp photo, at least 800 pixels wide, with the food in the middle. You can also drop a file on the picture.",
  actions,
  children,
}: {
  /** What the photo is of. */
  name: string;
  chosen: PreparedPhoto | null;
  onChange: (photo: PreparedPhoto | null) => void;
  /** True while a file is being prepared. */
  onReading?: (reading: boolean) => void;
  /** Shown while nothing is chosen. */
  placeholder: ReactNode;
  /** There is a saved photo already. */
  replaces?: boolean;
  disabled?: boolean;
  hint?: string;
  /** Buttons beside "Choose a photo" while nothing is chosen. */
  actions?: ReactNode;
  children?: ReactNode;
}) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);

  async function choose(file: File | undefined) {
    if (!file || reading || disabled) return;
    setError("");
    setReading(true);
    onReading?.(true);
    try {
      onChange(await preparePhoto(file));
    } catch (cause) {
      setError(cause instanceof PhotoError ? cause.message : cmsErrorText(cause));
    } finally {
      setReading(false);
      onReading?.(false);
    }
  }

  return (
    <div className="grid gap-5 sm:grid-cols-[14rem_minmax(0,1fr)]">
      <div
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          void choose(event.dataTransfer.files[0]);
        }}
        className={`aspect-square w-full max-w-56 overflow-hidden rounded-lg bg-surface ${dragging ? "outline-2 outline-dashed outline-brand" : ""}`}
      >
        {chosen ? <BlobImage blob={chosen.files[chosen.files.length - 1]} className="h-full w-full object-cover" /> : placeholder}
      </div>

      <fieldset disabled={disabled || reading} className="min-w-0 space-y-4">
        <input
          ref={fileInput}
          type="file"
          accept="image/*"
          className="sr-only"
          tabIndex={-1}
          aria-label={`Photo file for ${name}`}
          onChange={(event) => {
            void choose(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={() => fileInput.current?.click()}>
            {reading ? "Preparing…" : replaces || chosen ? "Choose another photo" : "Choose a photo"}
          </Button>
          {chosen ? <Button variant="ghost" onClick={() => onChange(null)}>Discard</Button> : actions}
        </div>
        <p className="text-sm text-secondary">
          {chosen ? `${chosen.width} × ${chosen.height} pixels. Not saved yet.` : hint}
        </p>
        {error ? <p role="alert" className="text-sm text-error">{error}</p> : null}
        {children}
      </fieldset>
    </div>
  );
}

export function PhotoStorageOff() {
  return (
    <p className="text-sm text-secondary">
      Photo storage is not switched on yet. Turn on R2 in the Cloudflare dashboard, then deploy the site again.
    </p>
  );
}
