"use client";

import Link from "next/link";
import { useState } from "react";
import { ingredientKinds } from "@/src/features/food-art/ingredientArt";
import { photoOf } from "../foodStudio";
import type { Ingredient } from "../types/foodStudio.types";
import { IngredientPicture } from "./IngredientPicture";

const filters = {
  all: { label: "All", test: () => true },
  missing: { label: "Need a photo", test: (item: Ingredient) => item.photos.length === 0 },
  ai: { label: "Made with AI", test: (item: Ingredient) => item.photos.some((photo) => photo.aiMade) },
  waiting: { label: "Waiting for approval", test: (item: Ingredient) => Boolean(photoOf(item, "draft")) },
} as const;

type Filter = keyof typeof filters;

function stateText(ingredient: Ingredient): string {
  if (photoOf(ingredient, "draft")) return "Waiting for approval";
  const photo = photoOf(ingredient, "approved");
  if (!photo) return "Needs a photo";
  return photo.aiMade ? "Made with AI" : "Has a photo";
}

export function IngredientList({ ingredients }: { ingredients: Ingredient[] }) {
  const [filter, setFilter] = useState<Filter>("all");
  const shown = ingredients.filter(filters[filter].test);

  return (
    <div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Show">
        {(Object.keys(filters) as Filter[]).map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={filter === id}
            onClick={() => setFilter(id)}
            className={`min-h-11 rounded-full border px-4 text-sm ${filter === id ? "border-primary bg-primary font-bold text-white" : "border-border bg-white text-primary hover:border-brand"}`}
          >
            {filters[id].label} <span className="tabular-nums">({ingredients.filter(filters[id].test).length})</span>
          </button>
        ))}
      </div>
      {shown.length === 0 ? <p className="mt-5 text-sm text-secondary">Nothing here.</p> : null}
      {Object.entries(ingredientKinds).map(([kind, label]) => {
        const items = shown.filter((ingredient) => ingredient.kind === kind);
        return items.length > 0 ? (
          <section key={kind} className="mt-6">
            <h3 className="text-sm font-bold text-secondary">{label}</h3>
            <ul className="mt-3 grid grid-cols-3 gap-4 sm:grid-cols-4 lg:grid-cols-7">
              {items.map((ingredient) => (
                <li key={ingredient.id}>
                  <Link href={`/cms/ingredients/${encodeURIComponent(ingredient.id)}`} className="block rounded-lg text-sm hover:text-brand">
                    <IngredientPicture ingredient={ingredient} className="aspect-square" />
                    <span className="mt-2 block break-words font-bold">{ingredient.name}</span>
                    <span className="block text-secondary">{stateText(ingredient)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null;
      })}
    </div>
  );
}
