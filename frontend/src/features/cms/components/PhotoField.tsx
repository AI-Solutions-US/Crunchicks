"use client";

import { useRef, useState, type ReactNode } from "react";
import { Button } from "@/src/components/ui/Button";
import { PhotoError, preparePhoto, type PreparedPhoto } from "../preparePhoto";
import type { PictureSubject } from "../types/pictures.types";
import { BlobImage } from "./BlobImage";
import { cmsErrorText } from "./cmsErrorText";
import { MakePictureButton } from "./PictureMaker";

/** Chooses, drops, and previews one photo. It saves nothing. */
export function PhotoField({
  name,
  subject = "dish",
  description,
  current,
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
  /** For a new picture: a whole dish, or one ingredient to cut out. */
  subject?: PictureSubject;
  /** For a new picture: what is in the dish. */
  description?: string;
  /** Address of the picture customers see now. */
  current?: string;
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
        {chosen ? <BlobImage blob={chosen.files[chosen.files.length - 1]} className={`h-full w-full ${chosen.transparent ? "object-contain" : "object-cover"}`} /> : placeholder}
      </div>

      <fieldset disabled={disabled || reading} className="min-w-0 space-y-4">
        <input
          ref={fileInput}
          type="file"
          accept="image/*"
          className="sr-only"
          tabIndex={-1}
          aria-label={`Photo file for ${name || "the new product"}`}
          onChange={(event) => {
            void choose(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={() => fileInput.current?.click()}>
            {reading ? "Preparing…" : replaces || chosen ? "Choose another photo" : "Choose a photo"}
          </Button>
          <MakePictureButton
            subject={subject}
            name={name}
            description={description}
            current={current}
            onUse={(photo) => {
              setError("");
              onChange(photo);
            }}
          />
          {chosen ? <Button variant="ghost" onClick={() => onChange(null)}>Discard</Button> : actions}
        </div>
        <p className="text-sm text-secondary">
          {chosen ? `${chosen.width} × ${chosen.height} pixels${chosen.aiMade ? ", made with AI" : ""}. Not saved yet.` : hint}
        </p>
        {error ? <p role="alert" className="text-sm text-error">{error}</p> : null}
        {children}
      </fieldset>
    </div>
  );
}

export function PhotoStorageOff() {
  return <p className="text-sm text-secondary">Photos cannot be stored here yet. Everything else works.</p>;
}
