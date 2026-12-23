"use client";

import { useRef, useState } from "react";
import { PhotoImage } from "@/src/components/shared/PhotoImage";
import { Button } from "@/src/components/ui/Button";
import { photoOf } from "../foodStudio";
import { preparePhoto, toBase64 } from "../preparePhoto";
import { approveIngredientPhoto, removeIngredientPhoto, uploadIngredientPhoto } from "../services/foodStudioService";
import type { Ingredient, IngredientPhoto } from "../types/foodStudio.types";
import { IngredientPicture } from "./IngredientPicture";
import { SaveMessage } from "./SaveMessage";
import { useSave } from "./useSave";

/** Upload a draft, compare it with what customers see now, then approve it. */
export function IngredientPhotoEditor({ ingredient: initial, storageReady }: { ingredient: Ingredient; storageReady: boolean }) {
  const [ingredient, setIngredient] = useState(initial);
  const [hasBackground, setHasBackground] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const { busy, message, save } = useSave();
  const draft = photoOf(ingredient, "draft");
  const approved = photoOf(ingredient, "approved");

  function upload(file: File | undefined) {
    if (!file) return;
    void save(async () => {
      const { files, transparent } = await preparePhoto(file);
      const encoded = await Promise.all(files.map(toBase64));
      setIngredient(await uploadIngredientPhoto(ingredient.id, encoded, draft?.photoId ?? null));
      setHasBackground(!transparent);
      return "Uploaded. Customers do not see it until you approve it.";
    });
  }

  function approve(photo: IngredientPhoto) {
    void save(async () => {
      setIngredient(await approveIngredientPhoto(ingredient.id, photo.photoId));
      return "Approved. Customers see it now.";
    });
  }

  function remove(photo: IngredientPhoto) {
    setConfirming(false);
    void save(async () => {
      setIngredient(await removeIngredientPhoto(ingredient.id, photo.photoId));
      return photo.state === "draft" ? "Draft removed." : "Photo removed. Customers see the drawing again.";
    });
  }

  if (!storageReady && ingredient.photos.length === 0) {
    return (
      <p className="text-sm text-secondary">
        Photo storage is not switched on yet. Turn on R2 in the Cloudflare dashboard, then deploy the site again.
      </p>
    );
  }

  return (
    <fieldset disabled={busy} className="min-w-0 space-y-4">
      <div className="grid gap-5 sm:grid-cols-2 lg:max-w-2xl">
        <figure>
          <figcaption className="mb-2 text-sm font-bold text-primary">Customers see</figcaption>
          <IngredientPicture ingredient={ingredient} className="aspect-square" />
          {approved ? (
            confirming ? (
              <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-primary">
                Remove this photo? It cannot be brought back.
                <Button variant="secondary" onClick={() => remove(approved)}>Remove</Button>
                <Button variant="ghost" onClick={() => setConfirming(false)}>Keep it</Button>
              </div>
            ) : (
              <Button variant="ghost" className="mt-2" onClick={() => setConfirming(true)}>Remove photo</Button>
            )
          ) : (
            <p className="mt-2 text-sm text-secondary">{ingredient.drawing ? "A drawing, until a photo is approved." : "Nothing yet."}</p>
          )}
        </figure>
        {draft ? (
          <figure>
            <figcaption className="mb-2 text-sm font-bold text-primary">Waiting for approval</figcaption>
            <span className="block aspect-square overflow-hidden rounded-lg bg-surface">
              <PhotoImage
                files={draft.files}
                sizes="20rem"
                fit="contain"
                className="h-full w-full"
                fallback={<span className="grid h-full place-items-center text-sm text-secondary">The photo could not be loaded.</span>}
              />
            </span>
            <div className="mt-2 flex flex-wrap gap-2">
              <Button onClick={() => approve(draft)}>Approve</Button>
              <Button variant="ghost" onClick={() => remove(draft)}>Discard</Button>
            </div>
            {hasBackground ? (
              <p className="mt-2 text-sm text-error">
                This photo has a background, so it will look like a square card in the picture. Use a cut-out if you can.
              </p>
            ) : null}
          </figure>
        ) : null}
      </div>
      <input
        ref={fileInput}
        type="file"
        accept="image/*"
        className="sr-only"
        tabIndex={-1}
        aria-label={`Photo file for ${ingredient.name}`}
        onChange={(event) => {
          upload(event.target.files?.[0]);
          event.target.value = "";
        }}
      />
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="secondary" onClick={() => fileInput.current?.click()}>
          {busy ? "Working…" : draft ? "Upload another" : "Upload a photo"}
        </Button>
        <SaveMessage message={message} />
      </div>
      <p className="max-w-prose text-sm text-secondary">
        Use a real photo of this ingredient alone, with the background removed and cropped close to the food. PNG and WebP
        files keep a removed background. Only use photos you have the right to use.
      </p>
    </fieldset>
  );
}
