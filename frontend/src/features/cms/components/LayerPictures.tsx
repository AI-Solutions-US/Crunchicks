"use client";

import { useRef, useState } from "react";
import { PhotoImage } from "@/src/components/shared/PhotoImage";
import { Button } from "@/src/components/ui/Button";
import { photoOf } from "../foodStudio";
import { makePicture } from "../makePicture";
import { approveIngredientPhoto, removeIngredientPhoto, uploadIngredientPhoto } from "../services/foodStudioService";
import type { Ingredient } from "../types/foodStudio.types";
import { pictureErrorText } from "./cmsErrorText";

/**
 * Makes the missing pictures of a dish's layers, one after the other. Each is
 * kept as a draft at once, so none is lost, and shows only after approval.
 */
export function LayerPictures({
  ingredients,
  onIngredient,
  onDone,
}: {
  /** Those in the dish without an approved photo. */
  ingredients: Ingredient[];
  /** Called with every changed ingredient. */
  onIngredient: (ingredient: Ingredient) => void;
  /** Called when nothing more is under way. */
  onDone: () => void;
}) {
  const [working, setWorking] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const stop = useRef(false);
  const without = ingredients.filter((ingredient) => !photoOf(ingredient, "draft"));

  async function run(ingredient: Ingredient, action: () => Promise<Ingredient>): Promise<boolean> {
    setWorking(ingredient.id);
    setErrors((all) => ({ ...all, [ingredient.id]: "" }));
    try {
      onIngredient(await action());
      return true;
    } catch (cause) {
      setErrors((all) => ({ ...all, [ingredient.id]: pictureErrorText(cause) }));
      return false;
    } finally {
      setWorking(null);
    }
  }

  const make = (ingredient: Ingredient) =>
    run(ingredient, async () => {
      const { photo } = await makePicture({ subject: ingredient.kind, name: ingredient.name });
      return uploadIngredientPhoto(ingredient, photo);
    });

  async function makeAll() {
    stop.current = false;
    for (const ingredient of without) {
      // After one failure the next would most likely fail too, and cost as much.
      if (stop.current || !(await make(ingredient))) break;
    }
    onDone();
  }

  const change = (...args: Parameters<typeof run>) => void run(...args).then(onDone);

  if (ingredients.length === 0) return null;
  const busy = working !== null;

  return (
    <section aria-labelledby="layer-pictures" className="mt-6 rounded-lg border border-border p-4">
      <h3 id="layer-pictures" className="text-sm font-bold text-primary">Pictures of the layers</h3>
      <p className="mt-1 max-w-prose text-sm text-secondary">
        Make them with AI from the ingredient names, then approve those that look like your food. An ingredient shows
        the same picture in every product.
      </p>
      <ul className="mt-3 grid grid-cols-2 gap-4">
        {ingredients.map((ingredient) => {
          const draft = photoOf(ingredient, "draft");
          const making = working === ingredient.id;
          return (
            <li key={ingredient.id} className="min-w-0 text-sm">
              <span
                aria-busy={making}
                className={`grid aspect-square place-items-center overflow-hidden rounded-lg bg-surface text-center text-secondary ${making ? "motion-safe:animate-pulse" : ""}`}
              >
                {draft ? (
                  <PhotoImage
                    files={draft.files}
                    alt={`New picture of ${ingredient.name}`}
                    sizes="14rem"
                    fit="contain"
                    className="h-full w-full"
                    fallback="The picture could not be loaded."
                  />
                ) : making ? "Making…" : "No picture yet"}
              </span>
              <p className="mt-2 break-words font-bold text-primary">{ingredient.name}</p>
              <div className="-ml-3 flex flex-wrap">
                {draft ? (
                  <Button
                    variant="ghost"
                    className="px-3"
                    disabled={busy}
                    aria-label={`Approve the picture of ${ingredient.name}`}
                    onClick={() => change(ingredient, () => approveIngredientPhoto(ingredient.id, draft.photoId))}
                  >
                    Approve
                  </Button>
                ) : null}
                <Button
                  variant="ghost"
                  className="px-3"
                  disabled={busy}
                  aria-label={`${draft ? "Make another" : "Make a"} picture of ${ingredient.name}`}
                  onClick={() => void make(ingredient).then(onDone)}
                >
                  {draft ? "Make again" : "Make"}
                </Button>
                {draft ? (
                  <Button
                    variant="ghost"
                    className="px-3"
                    disabled={busy}
                    aria-label={`Discard the picture of ${ingredient.name}`}
                    onClick={() => change(ingredient, () => removeIngredientPhoto(ingredient.id, draft.photoId))}
                  >
                    Discard
                  </Button>
                ) : null}
              </div>
              {errors[ingredient.id] ? <p role="alert" className="text-error">{errors[ingredient.id]}</p> : null}
            </li>
          );
        })}
      </ul>
      {without.length > 1 || busy ? (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button variant="secondary" onClick={() => void makeAll()} disabled={busy || without.length === 0}>
            {busy ? "Working…" : `Make all ${without.length} pictures`}
          </Button>
          {busy && without.length > 1 ? (
            <Button variant="ghost" onClick={() => { stop.current = true; }}>Stop after this one</Button>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
