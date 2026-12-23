"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { PhotoImage } from "@/src/components/shared/PhotoImage";
import { Button } from "@/src/components/ui/Button";
import { Input } from "@/src/components/ui/Input";
import { PhotoError, preparePhoto, toBase64, type PreparedPhoto } from "../preparePhoto";
import { describePhoto, removePhoto, savePhoto } from "../services/photoService";
import type { CmsPhoto, PhotoTargetType } from "../types/photos.types";
import { cmsErrorText } from "./cmsErrorText";

type Message = { ok: boolean; text: string } | null;
type Chosen = PreparedPhoto & { preview: string };

/** Adds, replaces, describes, or removes the photo of one product or category. */
export function PhotoEditor({
  targetType,
  targetId,
  name,
  photo: initialPhoto,
  storageReady,
  placeholder,
}: {
  targetType: PhotoTargetType;
  targetId: string;
  name: string;
  photo: CmsPhoto | null;
  storageReady: boolean;
  /** Shown while there is no photo. */
  placeholder: ReactNode;
}) {
  const router = useRouter();
  const inputId = useId();
  const fileInput = useRef<HTMLInputElement>(null);
  const [photo, setPhoto] = useState(initialPhoto);
  const [chosen, setChosen] = useState<Chosen | null>(null);
  const [altText, setAltText] = useState(initialPhoto?.alt ?? name);
  const [message, setMessage] = useState<Message>(null);
  const [busy, setBusy] = useState<"reading" | "saving" | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [dragging, setDragging] = useState(false);

  const preview = chosen?.preview;
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  async function run(step: "reading" | "saving", action: () => Promise<void>) {
    setMessage(null);
    setConfirming(false);
    setBusy(step);
    try {
      await action();
    } catch (cause) {
      setMessage({ ok: false, text: cause instanceof PhotoError ? cause.message : cmsErrorText(cause) });
    } finally {
      setBusy(null);
    }
  }

  function choose(file: File | undefined) {
    if (!file || busy) return;
    void run("reading", async () => {
      const prepared = await preparePhoto(file);
      setChosen({ ...prepared, preview: URL.createObjectURL(prepared.files[prepared.files.length - 1]) });
    });
  }

  function save() {
    void run("saving", async () => {
      if (chosen) {
        const files = await Promise.all(chosen.files.map(toBase64));
        setPhoto(
          await savePhoto(targetType, targetId, { altText, replaces: photo?.photoId ?? null, files }),
        );
        setChosen(null);
      } else if (photo) {
        setPhoto(await describePhoto(photo, altText));
      }
      setMessage({ ok: true, text: "Saved." });
      router.refresh();
    });
  }

  function remove() {
    if (!photo) return;
    void run("saving", async () => {
      await removePhoto(photo);
      setPhoto(null);
      setAltText(name);
      setMessage({ ok: true, text: "Photo removed." });
      router.refresh();
    });
  }

  if (!storageReady && !photo) {
    return (
      <p className="text-sm text-secondary">
        Photo storage is not switched on yet. Turn on R2 in the Cloudflare dashboard, then deploy the site again.
      </p>
    );
  }

  const changed = chosen !== null || (photo !== null && altText.trim() !== photo.alt);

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
          choose(event.dataTransfer.files[0]);
        }}
        className={`aspect-square w-full max-w-56 overflow-hidden rounded-lg bg-surface ${dragging ? "outline-2 outline-dashed outline-brand" : ""}`}
      >
        {chosen ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={chosen.preview} alt="" className="h-full w-full object-cover" />
        ) : photo ? (
          <PhotoImage files={photo.files} sizes="20rem" className="h-full w-full" fallback={placeholder} />
        ) : (
          placeholder
        )}
      </div>

      <fieldset disabled={busy !== null} className="min-w-0 space-y-4">
        <input
          ref={fileInput}
          id={inputId}
          type="file"
          accept="image/*"
          className="sr-only"
          tabIndex={-1}
          aria-label={`Photo file for ${name}`}
          onChange={(event) => {
            choose(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={() => fileInput.current?.click()}>
            {busy === "reading" ? "Preparing…" : photo || chosen ? "Choose another photo" : "Choose a photo"}
          </Button>
          {chosen ? (
            <Button variant="ghost" onClick={() => setChosen(null)}>Discard</Button>
          ) : photo && !confirming ? (
            <Button variant="ghost" onClick={() => setConfirming(true)}>Remove photo</Button>
          ) : null}
        </div>
        {confirming ? (
          <div className="flex flex-wrap items-center gap-3 text-sm text-primary">
            Remove this photo? It cannot be brought back.
            <Button variant="secondary" onClick={remove}>Remove</Button>
            <Button variant="ghost" onClick={() => setConfirming(false)}>Keep it</Button>
          </div>
        ) : null}
        <p className="text-sm text-secondary">
          {chosen
            ? `${chosen.width} × ${chosen.height} pixels. Not saved yet.`
            : "Use a sharp photo, at least 800 pixels wide, with the food in the middle. You can also drop a file on the picture."}
        </p>
        {photo || chosen ? (
          <>
            <label className="block text-sm font-bold text-primary">
              Description
              <Input
                value={altText}
                maxLength={200}
                onChange={(event) => setAltText(event.target.value)}
                className="mt-1.5 font-normal"
              />
              <span className="mt-1 block text-xs font-normal text-secondary">
                Read aloud to people who cannot see the photo. Say what is in it.
              </span>
            </label>
            <Button onClick={save} disabled={!changed || !altText.trim()}>
              {busy === "saving" ? "Saving…" : "Save photo"}
            </Button>
          </>
        ) : null}
        {message ? (
          <p role={message.ok ? "status" : "alert"} className={`text-sm ${message.ok ? "text-primary" : "text-error"}`}>
            {message.text}
          </p>
        ) : null}
      </fieldset>
    </div>
  );
}
