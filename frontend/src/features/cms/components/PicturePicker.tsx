"use client";

import { useEffect, useId, useRef, useState } from "react";
import { FoodIllustration } from "@/src/components/shared/FoodIllustration";
import { PhotoImage } from "@/src/components/shared/PhotoImage";
import { Button } from "@/src/components/ui/Button";
import { Input } from "@/src/components/ui/Input";
import { kindOf } from "@/src/features/food-art/composeDish";
import { choiceDrawing } from "@/src/features/food-art/dishFor";
import { ingredientKinds, type IngredientKind } from "@/src/features/food-art/ingredientArt";
import { photoOf } from "../foodStudio";
import { productsOffering, uploadTarget } from "../optionPictures";
import { pictureUrl } from "../pictureUrl";
import type { PreparedPhoto } from "../preparePhoto";
import { addIngredient, approveIngredientPhoto, uploadIngredientPhoto } from "../services/foodStudioService";
import type { CatalogProduct } from "../types/catalogAdmin.types";
import type { FoodStudio, Ingredient } from "../types/foodStudio.types";
import { selectClass } from "./IngredientForm";
import { IngredientPicture } from "./IngredientPicture";
import { PhotoField, PhotoStorageOff } from "./PhotoField";
import { SaveMessage } from "./SaveMessage";
import { useSave } from "./useSave";

function countOf(products: number): string {
  return `${products} ${products === 1 ? "product" : "products"}`;
}

/** The picture beside a choice in the options editor; opens the library. */
export function ChoicePicture({
  name,
  ingredient,
  onClick,
}: {
  name: string;
  ingredient: Ingredient | undefined;
  onClick: () => void;
}) {
  const drawing = choiceDrawing(name);
  const shown = ingredient && (ingredient.drawing || photoOf(ingredient, "approved"));
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!name.trim()}
      aria-label={shown || drawing ? `Picture for ${name}` : `Add a picture for ${name || "this choice"}`}
      title={name.trim() ? "Choose a picture" : "Name the choice first"}
      className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-lg border border-border bg-surface text-lg text-secondary transition-colors hover:border-brand hover:text-brand disabled:cursor-not-allowed disabled:opacity-50"
    >
      {shown ? (
        <IngredientPicture ingredient={ingredient} className="h-full w-full" />
      ) : drawing ? (
        <FoodIllustration variant={drawing} className="h-full w-full" />
      ) : (
        <span aria-hidden="true">+</span>
      )}
    </button>
  );
}

/** Chooses a picture from the shared library for one choice, or adds a new one to it. */
export function PicturePicker({
  optionName,
  heading,
  current,
  studio,
  product,
  otherProducts,
  onPick,
  onIngredient,
  onClose,
}: {
  optionName: string;
  /** The question the choice belongs to. */
  heading: string;
  current: string | null;
  studio: FoodStudio;
  product: CatalogProduct;
  otherProducts: CatalogProduct[];
  onPick: (ingredientId: string | null) => void;
  /** Called with every ingredient added or changed here. */
  onIngredient: (ingredient: Ingredient) => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [query, setQuery] = useState("");
  const [uploading, setUploading] = useState(false);
  const [photo, setPhoto] = useState<PreparedPhoto | null>(null);
  const [kind, setKind] = useState<IngredientKind>(
    () => kindOf({ id: "", label: optionName, art: choiceDrawing(optionName) ?? "" }, heading) ?? "other",
  );
  const { busy, message, save } = useSave();

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  const others = productsOffering(optionName, otherProducts);
  const target = uploadTarget(optionName, studio, [product, ...otherProducts]);
  const existing = target.ingredient;
  const draft = existing ? photoOf(existing, "draft") : undefined;
  const term = query.trim().toLowerCase();
  const found = studio.ingredients
    .filter((item) => item.name.toLowerCase().includes(term))
    .sort((left, right) => left.name.localeCompare(right.name));

  function upload() {
    if (!photo) return;
    void save(async () => {
      let ingredient = existing;
      if (!ingredient) {
        ingredient = await addIngredient({ name: optionName, kind, drawing: null });
        onIngredient(ingredient);
      }
      ingredient = await uploadIngredientPhoto(ingredient, photo);
      onIngredient(ingredient);
      setPhoto(null);
      if (target.needsApproval) return;
      await approve(ingredient);
    });
  }

  async function approve(ingredient: Ingredient) {
    const waiting = photoOf(ingredient, "draft");
    if (!waiting) return;
    onIngredient(await approveIngredientPhoto(ingredient.id, waiting.photoId));
    pick(ingredient.id);
  }

  /** Closing first gives the focus back to the button that opened this. */
  function pick(ingredientId: string | null) {
    dialog.current?.close();
    onPick(ingredientId);
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onCancel={(event) => {
        // Not while an upload is under way: its result would be lost.
        if (busy) event.preventDefault();
      }}
      onClose={(event) => {
        // In development React opens it twice, and the first close is reported late.
        if (!event.currentTarget.open) onClose();
      }}
      className="m-auto max-h-[90dvh] w-[min(44rem,calc(100vw-2rem))] overflow-y-auto rounded-xl bg-white p-6 text-primary backdrop:bg-primary/50"
    >
      <div className="flex items-start justify-between gap-4">
        <h2 id={titleId} className="text-lg font-bold">Picture for {optionName}</h2>
        <Button variant="ghost" onClick={() => dialog.current?.close()} disabled={busy}>Close</Button>
      </div>
      {others > 0 ? (
        <p className="mt-1 text-sm text-secondary">
          {others} other {others === 1 ? "product offers" : "products offer"} {optionName}. {others === 1 ? "It" : "They"} will show this picture too.
        </p>
      ) : null}

      {uploading ? (
        <fieldset disabled={busy} className="mt-5 min-w-0 space-y-4">
          {!studio.storageReady ? (
            <PhotoStorageOff />
          ) : existing && draft && !photo ? (
            <>
              <div className="grid grid-cols-2 gap-5">
                <figure>
                  <figcaption className="mb-2 text-sm font-bold">Customers see</figcaption>
                  <IngredientPicture ingredient={existing} className="aspect-square" />
                </figure>
                <figure>
                  <figcaption className="mb-2 text-sm font-bold">New picture</figcaption>
                  <span className="block aspect-square overflow-hidden rounded-lg bg-surface">
                    <PhotoImage
                      files={draft.files}
                      sizes="20rem"
                      fit="contain"
                      className="h-full w-full"
                      fallback={<span className="grid h-full place-items-center text-sm text-secondary">The photo could not be loaded.</span>}
                    />
                  </span>
                </figure>
              </div>
              <p className="text-sm text-secondary">
                Customers do not see the new picture yet. If you close this window, it waits in the Food Studio.
              </p>
              <Button onClick={() => void save(() => approve(existing))}>
                {target.usedIn > 0 ? `Replace in ${target.usedIn === 1 ? "1 product" : `all ${countOf(target.usedIn)}`}` : "Use this picture"}
              </Button>
            </>
          ) : (
            <>
              <PhotoField
                name={existing?.name ?? optionName}
                subject={existing?.kind ?? kind}
                current={existing ? pictureUrl(photoOf(existing, "approved")?.files, existing.drawing) : undefined}
                chosen={photo}
                onChange={setPhoto}
                disabled={busy}
                placeholder={<span className="grid h-full place-items-center text-sm text-secondary">No picture yet</span>}
                hint="Use a photo of this ingredient alone, with the background removed and cropped close to the food."
              />
              {photo && !photo.transparent ? (
                <p className="text-sm text-error">
                  This photo has a background, so it will look like a square card. Use a cut-out if you can.
                </p>
              ) : null}
              {existing ? null : (
                <label className="block max-w-xs text-sm font-bold">
                  Kind
                  <select value={kind} onChange={(event) => setKind(event.target.value as IngredientKind)} className={`mt-1.5 ${selectClass}`}>
                    {Object.entries(ingredientKinds).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
                  </select>
                </label>
              )}
              <Button onClick={upload} disabled={!photo}>
                {busy ? "Uploading…" : target.needsApproval ? "Upload and compare" : "Use this picture"}
              </Button>
            </>
          )}
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="ghost" onClick={() => { setUploading(false); setPhoto(null); }}>Back to the library</Button>
            <SaveMessage message={message} />
          </div>
        </fieldset>
      ) : (
        <div className="mt-5 space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <Input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search pictures"
              aria-label="Search pictures"
              className="min-w-48 flex-1"
            />
            <Button variant="secondary" onClick={() => setUploading(true)}>Add a new picture</Button>
            <Button variant="ghost" onClick={() => pick(null)} disabled={current === null}>No picture</Button>
          </div>
          {found.length > 0 ? (
            <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5">
              {found.map((ingredient) => (
                <li key={ingredient.id}>
                  <button
                    type="button"
                    onClick={() => pick(ingredient.id)}
                    aria-pressed={ingredient.id === current}
                    className={`block h-full w-full rounded-lg border p-2 text-left text-xs font-bold transition-colors ${
                      ingredient.id === current ? "border-brand bg-cream" : "border-border hover:border-brand"
                    }`}
                  >
                    <IngredientPicture ingredient={ingredient} className="mb-2 aspect-square w-full" />
                    {ingredient.name}
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-secondary">
              {studio.ingredients.length === 0 ? "The library is empty. Add the first picture." : "No pictures match."}
            </p>
          )}
        </div>
      )}
    </dialog>
  );
}
