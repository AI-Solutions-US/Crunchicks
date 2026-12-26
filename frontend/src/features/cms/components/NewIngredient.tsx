"use client";

import { useState } from "react";
import { Button } from "@/src/components/ui/Button";
import { Input } from "@/src/components/ui/Input";
import { ingredientKinds, type IngredientKind } from "@/src/features/food-art/ingredientArt";
import { addIngredient } from "../services/foodStudioService";
import type { Ingredient } from "../types/foodStudio.types";
import { selectClass } from "./IngredientForm";
import { SaveMessage } from "./SaveMessage";
import { useSave } from "./useSave";

/** Adds an ingredient to the library without leaving the dish. */
export function NewIngredient({ onAdded }: { onAdded: (ingredient: Ingredient) => void }) {
  const { busy, message, save } = useSave();
  const [name, setName] = useState("");
  const [kind, setKind] = useState<IngredientKind>("topping");

  return (
    <details className="mt-3">
      <summary className="flex min-h-11 cursor-pointer items-center text-sm font-bold text-primary">Add an ingredient that is not in the list</summary>
      <fieldset disabled={busy} className="flex min-w-0 flex-wrap items-end gap-3 pt-2">
        <label className="min-w-0 grow basis-40 text-sm font-bold text-primary">
          Name
          <Input value={name} maxLength={80} placeholder="Shredded lettuce" onChange={(event) => setName(event.target.value)} className="mt-1.5 font-normal" />
        </label>
        <label className="min-w-0 grow basis-32 text-sm font-bold text-primary">
          Kind
          <select value={kind} onChange={(event) => setKind(event.target.value as IngredientKind)} className={`mt-1.5 ${selectClass}`}>
            {Object.entries(ingredientKinds).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
        </label>
        <Button
          variant="secondary"
          disabled={!name.trim()}
          onClick={() =>
            void save(async () => {
              onAdded(await addIngredient({ name: name.trim(), kind, drawing: null }));
              setName("");
            })
          }
        >
          Add layer
        </Button>
      </fieldset>
      <SaveMessage message={message} />
    </details>
  );
}
