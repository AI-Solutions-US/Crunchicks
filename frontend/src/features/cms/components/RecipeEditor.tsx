"use client";

import { useState } from "react";
import { Button } from "@/src/components/ui/Button";
import { Card } from "@/src/components/ui/Card";
import { Input } from "@/src/components/ui/Input";
import Link from "next/link";
import { ingredientKinds } from "@/src/features/food-art/ingredientArt";
import { photoOf } from "../foodStudio";
import { saveRecipe } from "../services/foodStudioService";
import type { Ingredient, Recipe, RecipePart } from "../types/foodStudio.types";
import { selectClass } from "./IngredientForm";
import { IngredientPicture } from "./IngredientPicture";
import { SaveMessage } from "./SaveMessage";
import { useSave } from "./useSave";

const MAX_PARTS = 30;

type Row = RecipePart & { key: number };

/** Rows are shown from the top of the dish down; recipes are stored from the bottom up. */
function toRows(recipe: Recipe | undefined): Row[] {
  return (recipe?.parts ?? []).map((part, index) => ({ ...part, key: index })).reverse();
}

/** What is always in a product. Its sauces, sides, and drinks are choices instead. */
export function RecipeEditor({ productId, recipe: initial, ingredients }: { productId: string; recipe?: Recipe; ingredients: Ingredient[] }) {
  const [recipe, setRecipe] = useState(initial);
  const [rows, setRows] = useState(() => toRows(initial));
  const [adding, setAdding] = useState("");
  const { busy, message, save } = useSave();
  const byId = new Map(ingredients.map((ingredient) => [ingredient.id, ingredient]));
  const parts = rows.map(({ ingredientId, label, place }): RecipePart => ({ ingredientId, label: label.trim(), place })).reverse();
  const changed = JSON.stringify(parts) !== JSON.stringify(recipe?.parts ?? []);

  function change(key: number, part: Partial<RecipePart>) {
    setRows((current) => current.map((row) => (row.key === key ? { ...row, ...part } : row)));
  }

  function move(index: number, by: -1 | 1) {
    setRows((current) => {
      const next = [...current];
      [next[index], next[index + by]] = [next[index + by], next[index]];
      return next;
    });
  }

  function add(ingredientId: string) {
    if (!ingredientId) return;
    const key = Math.max(-1, ...rows.map((row) => row.key)) + 1;
    setRows((current) => [{ ingredientId, label: "", place: "stack", key }, ...current]);
    setAdding("");
  }

  function submit() {
    void save(async () => {
      const saved = await saveRecipe(productId, parts, recipe?.updatedAt ?? null);
      setRecipe(saved);
      setRows(toRows(saved));
      return "Saved.";
    });
  }

  return (
    <Card className="p-6">
      <h2 id="ingredients" className="scroll-mt-6 text-lg font-bold text-primary">Ingredients</h2>
      <p className="mb-4 mt-1 max-w-prose text-sm text-secondary">
        What is always in this product, from the top down. Approved photos take the place of the drawings in the product
        window. A part that is not in the drawing yet, and the order, will show once views can be arranged.
      </p>
      <fieldset disabled={busy} className="min-w-0">
        {rows.length > 0 ? (
          <ol className="divide-y divide-border border-y border-border">
            {rows.map((row, index) => {
              const ingredient = byId.get(row.ingredientId);
              const name = ingredient?.name ?? "Removed ingredient";
              return (
                <li key={row.key} className="grid grid-cols-[3rem_minmax(0,1fr)] items-center gap-x-4 gap-y-2 py-3 lg:grid-cols-[3rem_minmax(0,1fr)_14rem_11rem_auto]">
                  <IngredientPicture ingredient={ingredient ?? { drawing: null, photos: [] }} className="h-12 w-12" />
                  <span className="min-w-0 text-sm">
                    <Link href={`/cms/ingredients/${encodeURIComponent(row.ingredientId)}`} className="font-bold text-primary hover:text-brand">{name}</Link>
                    <span className="block text-secondary">{ingredient && photoOf(ingredient, "approved") ? "Has a photo" : "Needs a photo"}</span>
                  </span>
                  <Input
                    value={row.label}
                    maxLength={60}
                    placeholder={name}
                    aria-label={`Label for ${name}`}
                    onChange={(event) => change(row.key, { label: event.target.value })}
                    className="col-span-2 lg:col-span-1"
                  />
                  <select
                    value={row.place}
                    aria-label={`Place of ${name}`}
                    onChange={(event) => change(row.key, { place: event.target.value as RecipePart["place"] })}
                    className={`col-span-2 lg:col-span-1 ${selectClass}`}
                  >
                    <option value="stack">In the dish</option>
                    <option value="side">Beside it</option>
                  </select>
                  <span className="col-span-2 flex flex-wrap lg:col-span-1">
                    <Button variant="ghost" className="px-3" disabled={index === 0} aria-label={`Move ${name} up`} onClick={() => move(index, -1)}>Up</Button>
                    <Button variant="ghost" className="px-3" disabled={index === rows.length - 1} aria-label={`Move ${name} down`} onClick={() => move(index, 1)}>Down</Button>
                    <Button variant="ghost" className="px-3" aria-label={`Take out ${name}`} onClick={() => setRows((current) => current.filter((item) => item !== row))}>Take out</Button>
                  </span>
                </li>
              );
            })}
          </ol>
        ) : (
          <p className="text-sm text-primary">No ingredients yet.</p>
        )}
        <div className="mt-4 flex flex-wrap items-center gap-3">
          {rows.length < MAX_PARTS ? (
            <select value={adding} aria-label="Add an ingredient" onChange={(event) => add(event.target.value)} className={`${selectClass} sm:w-64`}>
              <option value="">Add an ingredient…</option>
              {Object.entries(ingredientKinds).map(([kind, label]) => {
                const items = ingredients.filter((ingredient) => ingredient.kind === kind);
                return items.length > 0 ? (
                  <optgroup key={kind} label={label}>
                    {items.map((ingredient) => <option key={ingredient.id} value={ingredient.id}>{ingredient.name}</option>)}
                  </optgroup>
                ) : null;
              })}
            </select>
          ) : null}
          <Button onClick={submit} disabled={!changed}>Save ingredients</Button>
          <SaveMessage message={message} />
        </div>
      </fieldset>
      <p className="mt-4 text-sm text-secondary">
        Missing one? Add it in the <Link href="/cms/ingredients" className="font-bold text-brand">Food Studio</Link> first.
      </p>
    </Card>
  );
}
