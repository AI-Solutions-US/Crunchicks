"use client";

import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { PhotoImage } from "@/src/components/shared/PhotoImage";
import { Button } from "@/src/components/ui/Button";
import { Input } from "@/src/components/ui/Input";
import { forgetUnsavedPhoto, unsavedPhoto } from "../addProduct";
import { toBase64, type PreparedPhoto } from "../preparePhoto";
import { describePhoto, removePhoto, savePhoto } from "../services/photoService";
import { pictureUrl } from "../pictureUrl";
import type { CmsPhoto, PhotoTargetType } from "../types/photos.types";
import { cmsErrorText } from "./cmsErrorText";
import { PhotoField, PhotoStorageOff } from "./PhotoField";

type Message = { ok: boolean; text: string } | null;

/** Adds, replaces, describes, or removes the photo of one product or category. */
export function PhotoEditor({
  targetType,
  targetId,
  name,
  description,
  drawing,
  photo: initialPhoto,
  storageReady,
  placeholder,
}: {
  targetType: PhotoTargetType;
  targetId: string;
  name: string;
  /** What is in the dish, for a new picture of it. */
  description?: string;
  /** The built-in picture customers see without a photo. */
  drawing?: string;
  photo: CmsPhoto | null;
  storageReady: boolean;
  /** Shown while there is no photo. */
  placeholder: ReactNode;
}) {
  const router = useRouter();
  const [photo, setPhoto] = useState(initialPhoto);
  // A photo that failed to upload when the product was added is offered again.
  const [chosen, setChosen] = useState<PreparedPhoto | null>(() =>
    targetType === "product" && !initialPhoto ? unsavedPhoto(targetId) : null,
  );
  const [altText, setAltText] = useState(initialPhoto?.alt ?? name);
  const [message, setMessage] = useState<Message>(null);
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);

  function change(next: PreparedPhoto | null) {
    setChosen(next);
    setConfirming(false);
    setMessage(null);
    if (targetType === "product") forgetUnsavedPhoto(targetId);
  }

  async function run(action: () => Promise<void>) {
    setMessage(null);
    setConfirming(false);
    setSaving(true);
    try {
      await action();
    } catch (cause) {
      setMessage({ ok: false, text: cmsErrorText(cause) });
    } finally {
      setSaving(false);
    }
  }

  function save() {
    void run(async () => {
      if (chosen) {
        const files = await Promise.all(chosen.files.map(toBase64));
        setPhoto(
          await savePhoto(targetType, targetId, { altText, replaces: photo?.photoId ?? null, files, aiMade: Boolean(chosen.aiMade) }),
        );
        change(null);
      } else if (photo) {
        setPhoto(await describePhoto(photo, altText));
      }
      setMessage({ ok: true, text: "Saved." });
      router.refresh();
    });
  }

  function remove() {
    if (!photo) return;
    void run(async () => {
      await removePhoto(photo);
      setPhoto(null);
      setAltText(name);
      setMessage({ ok: true, text: "Photo removed." });
      router.refresh();
    });
  }

  if (!storageReady && !photo) return <PhotoStorageOff />;

  const changed = chosen !== null || (photo !== null && altText.trim() !== photo.alt);

  return (
    <PhotoField
      name={name}
      description={description}
      current={pictureUrl(photo?.files, drawing)}
      chosen={chosen}
      onChange={change}
      disabled={saving}
      replaces={photo !== null}
      placeholder={
        photo ? <PhotoImage files={photo.files} sizes="20rem" className="h-full w-full" fallback={placeholder} /> : placeholder
      }
      actions={
        photo && !confirming ? <Button variant="ghost" onClick={() => setConfirming(true)}>Remove photo</Button> : null
      }
    >
      {confirming ? (
        <div className="flex flex-wrap items-center gap-3 text-sm text-primary">
          Remove this photo? It cannot be brought back.
          <Button variant="secondary" onClick={remove}>Remove</Button>
          <Button variant="ghost" onClick={() => setConfirming(false)}>Keep it</Button>
        </div>
      ) : null}
      {photo?.aiMade && !chosen ? <p className="text-sm text-secondary">This picture was made with AI. Customers are told so.</p> : null}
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
            {saving ? "Saving…" : "Save photo"}
          </Button>
        </>
      ) : null}
      {message ? (
        <p role={message.ok ? "status" : "alert"} className={`text-sm ${message.ok ? "text-primary" : "text-error"}`}>
          {message.text}
        </p>
      ) : null}
    </PhotoField>
  );
}
