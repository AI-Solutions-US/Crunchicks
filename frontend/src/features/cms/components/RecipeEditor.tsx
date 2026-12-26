"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Button } from "@/src/components/ui/Button";
import { Card } from "@/src/components/ui/Card";
import { composeDish } from "@/src/features/food-art/composeDish";
import { ingredientKinds, type DishStyle } from "@/src/features/food-art/ingredientArt";
import type { PhotoFile } from "@/src/lib/photo";
import { layerProblems, previewInput, staysClosed } from "../dishPreview";
import { optionKey, photoOf } from "../foodStudio";
import { saveRecipe } from "../services/foodStudioService";
import type { CatalogProduct } from "../types/catalogAdmin.types";
import type { FoodStudio, Ingredient, Recipe, RecipePart } from "../types/foodStudio.types";
import { DishPreview, type PreviewScreen } from "./DishPreview";
import { selectClass } from "./IngredientForm";
import { LayerList, type LayerRow } from "./LayerList";
import { LayerPictures } from "./LayerPictures";
import { NewIngredient } from "./NewIngredient";
import { SaveMessage } from "./SaveMessage";
import { useSave } from "./useSave";

const MAX_PARTS = 30;

const STYLES: { style: DishStyle | null; name: string; text: string }[] = [
  { style: null, name: "Built-in drawing", text: "The drawing chosen by the product’s name, with your approved photos." },
  { style: "stack", name: "Stack", text: "Layers on top of each other, such as a sandwich or wrap." },
  { style: "bowl", name: "Bowl", text: "The bottom layer is the bowl, the next one its base, such as rice. The rest lies on top." },
  { style: "none", name: "Does not open", text: "Customers see only the finished dish." },
];

/** Rows are shown from the top of the dish down; recipes are stored from the bottom up. */
function toRows(recipe: Recipe | undefined): LayerRow[] {
  return (recipe?.parts ?? []).map((part, index) => ({ ...part, id: index + 1 })).reverse();
}

function toPart({ ingredientId, optionGroup, label, place, size }: RecipePart): RecipePart {
  return { ingredientId, optionGroup, label: label.trim(), place, size };
}

type RecipeEditorProps = { product: CatalogProduct; recipe?: Recipe; studio: FoodStudio; photo?: PhotoFile[] };

/** What is always in a product, and how its picture comes apart. */
export function RecipeEditor({ product, recipe: initial, studio: loadedStudio, photo }: RecipeEditorProps) {
  const router = useRouter();
  // Ingredients added or changed here count until the page has loaded the library again.
  const [local, setLocal] = useState<{ after: FoodStudio; ingredients: Ingredient[] }>();
  const studio = useMemo((): FoodStudio => {
    const known = new Map(loadedStudio.ingredients.map((ingredient) => [ingredient.id, ingredient]));
    if (local?.after === loadedStudio) for (const item of local.ingredients) known.set(item.id, item);
    return { ...loadedStudio, ingredients: [...known.values()] };
  }, [loadedStudio, local]);
  const [recipe, setRecipe] = useState(initial);
  const [style, setStyle] = useState(initial?.style ?? null);
  const [rows, setRows] = useState(() => toRows(initial));
  const [screen, setScreen] = useState<PreviewScreen>("phone");
  const { busy, message, save } = useSave();

  const ingredients = useMemo(() => new Map(studio.ingredients.map((ingredient) => [ingredient.id, ingredient])), [studio.ingredients]);
  const questions = [...new Map(product.groups.map(({ title }) => [optionKey(title), title])).values()];
  const parts = useMemo(() => rows.map(toPart).reverse(), [rows]);
  const input = useMemo(() => previewInput(product, style, parts, studio), [product, style, parts, studio]);

  const savedStyle = recipe?.style ?? null;
  const changed = style !== savedStyle || JSON.stringify(parts) !== JSON.stringify((recipe?.parts ?? []).map(toPart));
  const arranged = style === "stack" || style === "bowl";
  const tooFew = arranged && parts.filter((part) => part.place === "stack").length < 2;
  const problems = arranged ? layerProblems(parts, studio, product, photo !== undefined) : [];
  const problemOf = new Map(problems.map(({ index, text }) => [rows[rows.length - 1 - index].id, text]));
  const unpictured = [...new Set(parts.flatMap((part) => part.ingredientId ?? []))]
    .flatMap((id) => ingredients.get(id) ?? [])
    .filter((ingredient) => !photoOf(ingredient, "approved"));
  const closed = staysClosed(composeDish(input), style, photo !== undefined);

  function add(value: string) {
    if (!value) return;
    const question = value.startsWith("question ") ? value.slice("question ".length) : null;
    const id = Math.max(0, ...rows.map((row) => row.id)) + 1;
    setRows((current) => [
      { id, ingredientId: question === null ? value : null, optionGroup: question, label: "", place: "stack", size: "normal" },
      ...current,
    ]);
  }

  function keep(ingredient: Ingredient) {
    setLocal((current) => {
      const before = current?.after === loadedStudio ? current.ingredients : [];
      return { after: loadedStudio, ingredients: [...before.filter((item) => item.id !== ingredient.id), ingredient] };
    });
  }

  function submit() {
    void save(async () => {
      const saved = await saveRecipe(product.productId, style, parts, recipe?.updatedAt ?? null);
      setRecipe(saved);
      setRows(toRows(saved));
      return "Saved.";
    });
  }

  return (
    <Card className="p-6">
      <h2 id="ingredients" className="scroll-mt-6 text-lg font-bold text-primary">What’s inside</h2>
      <p className="mb-5 mt-1 max-w-prose text-sm text-secondary">
        What is always in this product, and how it comes apart when customers press “See what’s inside”.
      </p>
      <fieldset disabled={busy} className="min-w-0">
        <fieldset className="min-w-0">
          <legend className="text-sm font-bold text-primary">Style</legend>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {/* Once a style is saved, there is no way back to the drawing by name. */}
            {STYLES.filter((item) => item.style !== null || savedStyle === null).map((item) => (
              <label key={item.name} className={`flex cursor-pointer gap-3 rounded-lg border p-3 text-sm ${item.style === style ? "border-brand bg-cream" : "border-border"}`}>
                <input type="radio" name="dish-style" checked={item.style === style} onChange={() => setStyle(item.style)} className="mt-0.5 h-4 w-4 shrink-0 accent-brand" />
                <span>
                  <span className="block font-bold text-primary">{item.name}</span>
                  <span className="block text-secondary">{item.text}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className={`mt-6 grid gap-6 ${screen === "phone" ? "lg:grid-cols-[minmax(0,1fr)_minmax(0,24.5rem)]" : ""}`}>
          <div className={`min-w-0 ${screen === "desktop" ? "order-2" : ""}`}>
            <h3 className="mb-2 text-sm font-bold text-primary">{arranged ? "Layers, from the top down" : "Ingredients, from the top down"}</h3>
            {rows.length > 0 ? (
              <LayerList rows={rows} ingredients={ingredients} problems={problemOf} arranged={arranged} onChange={setRows} />
            ) : (
              <p className="text-sm text-primary">Nothing here yet.</p>
            )}
            {rows.length < MAX_PARTS && (studio.ingredients.length > 0 || (arranged && questions.length > 0)) ? (
              <select value="" aria-label="Add a layer" onChange={(event) => add(event.target.value)} className={`mt-4 ${selectClass} sm:w-72`}>
                <option value="">Add a layer…</option>
                {arranged && questions.length > 0 ? (
                  <optgroup label="Customer’s choice">
                    {questions.map((title) => <option key={title} value={`question ${title}`}>Customer’s choice: {title}</option>)}
                  </optgroup>
                ) : null}
                {Object.entries(ingredientKinds).map(([kind, label]) => {
                  const items = studio.ingredients.filter((ingredient) => ingredient.kind === kind);
                  return items.length > 0 ? (
                    <optgroup key={kind} label={label}>
                      {items.map((ingredient) => <option key={ingredient.id} value={ingredient.id}>{ingredient.name}</option>)}
                    </optgroup>
                  ) : null;
                })}
              </select>
            ) : null}
            {rows.length < MAX_PARTS ? (
              <NewIngredient
                onAdded={(ingredient) => {
                  keep(ingredient);
                  add(ingredient.id);
                }}
              />
            ) : null}
            {studio.storageReady ? <LayerPictures ingredients={unpictured} onIngredient={keep} onDone={() => router.refresh()} /> : null}
          </div>

          <div className="min-w-0 self-start lg:sticky lg:top-6">
            <h3 className="mb-2 text-sm font-bold text-primary">Preview</h3>
            <DishPreview input={input} photo={photo} screen={screen} onScreen={setScreen} />
            {closed ? (
              <div role="status" className="mt-3 text-sm text-primary">
                <p className="font-bold">Customers cannot open this dish yet.</p>
                {problems.length > 0 ? (
                  <ul className="mt-1 list-disc pl-5">
                    {problems.map(({ index, text }) => <li key={index}>{text}</li>)}
                  </ul>
                ) : (
                  <p className="mt-1">
                    {arranged
                      ? "Add at least two layers that are always in it."
                      : "The product has a photo, so everything in the drawing needs an approved photo too."}
                  </p>
                )}
              </div>
            ) : null}
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Button onClick={submit} disabled={!changed || tooFew}>{busy ? "Saving…" : "Save what’s inside"}</Button>
          {tooFew ? <p className="text-sm text-secondary">Add at least two layers that are in the dish.</p> : null}
          <SaveMessage message={message} />
        </div>
      </fieldset>
    </Card>
  );
}
