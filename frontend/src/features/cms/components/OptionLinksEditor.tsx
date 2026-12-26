"use client";

import { useState } from "react";
import { Button } from "@/src/components/ui/Button";
import { optionKey } from "../foodStudio";
import { linkOptions } from "../services/foodStudioService";
import type { Ingredient, OptionLink } from "../types/foodStudio.types";
import { selectClass } from "./IngredientForm";
import { IngredientPicture } from "./IngredientPicture";
import { SaveMessage } from "./SaveMessage";
import { useSave } from "./useSave";

function toRecord(links: OptionLink[]): Record<string, string> {
  return Object.fromEntries(links.map((link) => [optionKey(link.optionName), link.ingredientId]));
}

/** Which ingredient each choice on the menu shows. A name counts for every product. */
export function OptionLinksEditor({
  choices,
  links: loaded,
  ingredients,
}: {
  choices: { name: string; heading: string }[];
  links: OptionLink[];
  ingredients: Ingredient[];
}) {
  // The answer to a save counts until the page has loaded the links again.
  const [saved, setSaved] = useState<{ after: OptionLink[]; links: OptionLink[] } | null>(null);
  const links = toRecord(saved?.after === loaded ? saved.links : loaded);
  const [edits, setEdits] = useState<Record<string, string>>({});
  const { busy, message, save } = useSave();
  const byId = new Map(ingredients.map((ingredient) => [ingredient.id, ingredient]));
  const changes = choices.flatMap(({ name }) => {
    const key = optionKey(name);
    return key in edits && edits[key] !== (links[key] ?? "") ? [{ optionName: name, ingredientId: edits[key] || null }] : [];
  });

  function submit() {
    void save(async () => {
      setSaved({ after: loaded, links: (await linkOptions(changes)).links });
      setEdits({});
      return "Saved.";
    });
  }

  return (
    <fieldset disabled={busy} className="min-w-0">
      <p className="mb-2 text-sm text-secondary">You can also choose these while editing a product.</p>
      <ul className="grid gap-x-8 sm:grid-cols-2">
        {choices.map(({ name, heading }) => {
          const key = optionKey(name);
          const id = edits[key] ?? links[key] ?? "";
          return (
            <li key={key} className="grid grid-cols-[3rem_minmax(0,1fr)_minmax(0,1.2fr)] items-center gap-3 border-b border-border py-3">
              <IngredientPicture ingredient={byId.get(id) ?? { drawing: null, photos: [] }} className="h-12 w-12" />
              <span className="min-w-0 text-sm">
                <span className="block font-bold text-primary">{name}</span>
                <span className="block truncate text-secondary">{heading}</span>
              </span>
              <select value={id} aria-label={`Ingredient for ${name}`} onChange={(event) => setEdits((current) => ({ ...current, [key]: event.target.value }))} className={selectClass}>
                <option value="">Not linked</option>
                {ingredients.map((ingredient) => <option key={ingredient.id} value={ingredient.id}>{ingredient.name}</option>)}
              </select>
            </li>
          );
        })}
      </ul>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button onClick={submit} disabled={changes.length === 0}>
          {changes.length > 0 ? `Save ${changes.length} ${changes.length === 1 ? "choice" : "choices"}` : "Save choices"}
        </Button>
        <SaveMessage message={message} />
      </div>
    </fieldset>
  );
}
