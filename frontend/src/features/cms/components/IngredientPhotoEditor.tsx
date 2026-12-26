"use client";

import { useRef, useState } from "react";
import { PhotoImage } from "@/src/components/shared/PhotoImage";
import { Button } from "@/src/components/ui/Button";
import { photoOf } from "../foodStudio";
import { pictureUrl } from "../pictureUrl";
import { preparePhoto, type PreparedPhoto } from "../preparePhoto";
import { approveIngredientPhoto, removeIngredientPhoto, uploadIngredientPhoto } from "../services/foodStudioService";
import type { Ingredient, IngredientPhoto } from "../types/foodStudio.types";
import { IngredientPicture } from "./IngredientPicture";
import { PhotoStorageOff } from "./PhotoField";
import { MakePictureButton } from "./PictureMaker";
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

  function upload(prepare: () => Promise<PreparedPhoto>) {
    void save(async () => {
      const photo = await prepare();
      setIngredient(await uploadIngredientPhoto(ingredient, photo));
      setHasBackground(!photo.transparent);
      return "Saved as a draft. Customers do not see it until you approve it.";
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
      <PhotoStorageOff />
    );
  }

  return (
    <fieldset disabled={busy} className="min-w-0 space-y-4">
      <div className="grid gap-5 sm:grid-cols-2 lg:max-w-2xl">
        <figure>
          <figcaption className="mb-2 text-sm font-bold text-primary">Customers see</figcaption>
          <IngredientPicture ingredient={ingredient} className="aspect-square" />
          {approved?.aiMade ? <p className="mt-2 text-sm text-secondary">Made with AI.</p> : null}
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
          const file = event.target.files?.[0];
          if (file) upload(() => preparePhoto(file));
          event.target.value = "";
        }}
      />
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="secondary" onClick={() => fileInput.current?.click()}>
          {busy ? "Working…" : draft ? "Upload another" : "Upload a photo"}
        </Button>
        <MakePictureButton
          subject={ingredient.kind}
          name={ingredient.name}
          current={pictureUrl(approved?.files, ingredient.drawing)}
          onUse={(photo) => upload(async () => photo)}
        />
        <SaveMessage message={message} />
      </div>
      <p className="max-w-prose text-sm text-secondary">
        A real photo is best: this ingredient alone, with the background removed and cropped close to the food. PNG and
        WebP files keep a removed background. Only use photos you have the right to use. A picture made with AI has no
        background already, and customers are told that it is not a photo.
      </p>
    </fieldset>
  );
}
