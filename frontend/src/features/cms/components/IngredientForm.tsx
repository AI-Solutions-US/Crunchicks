"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/src/components/ui/Button";
import { Input } from "@/src/components/ui/Input";
import { dishDrawings, ingredientKinds, partDrawings, vesselDrawings, type IngredientKind } from "@/src/features/food-art/ingredientArt";
import { addIngredient, removeIngredient, saveIngredient } from "../services/foodStudioService";
import type { Ingredient } from "../types/foodStudio.types";
import { IngredientPicture } from "./IngredientPicture";
import { SaveMessage } from "./SaveMessage";
import { useSave } from "./useSave";

const kinds = Object.entries(ingredientKinds) as [IngredientKind, string][];
const drawings = Object.entries({ ...partDrawings, ...dishDrawings, ...vesselDrawings }).map(([id, drawing]) => ({ id, ...drawing }));
const labelClass = "block text-sm font-bold text-primary";
export const selectClass =
  "block min-h-12 w-full min-w-0 rounded-lg border border-border bg-white px-4 text-base font-normal text-primary";

/** Name, kind, and drawing of a new or existing ingredient. */
export function IngredientForm({ ingredient, inUse = false }: { ingredient?: Ingredient; inUse?: boolean }) {
  const router = useRouter();
  const { busy, message, save } = useSave();
  const [name, setName] = useState(ingredient?.name ?? "");
  const [kind, setKind] = useState<IngredientKind>(ingredient?.kind ?? "topping");
  const [drawing, setDrawing] = useState(ingredient?.drawing ?? "");
  const [confirming, setConfirming] = useState(false);

  function submit(event: FormEvent) {
    event.preventDefault();
    const input = { name: name.trim(), kind, drawing: drawing || null };
    void save(async () => {
      if (ingredient) {
        await saveIngredient(ingredient, input);
        return "Saved.";
      }
      const added = await addIngredient(input);
      router.push(`/cms/ingredients/${encodeURIComponent(added.id)}`);
    });
  }

  function remove() {
    if (!ingredient) return;
    void save(async () => {
      await removeIngredient(ingredient);
      router.push("/cms/ingredients");
      router.refresh();
    });
  }

  return (
    <form onSubmit={submit}>
      <fieldset disabled={busy} className="grid gap-4 sm:grid-cols-3">
        <label className={labelClass}>
          Name
          <Input value={name} maxLength={80} required onChange={(event) => setName(event.target.value)} className="mt-1.5 font-normal" />
        </label>
        <label className={labelClass}>
          Kind
          <select value={kind} onChange={(event) => setKind(event.target.value as IngredientKind)} className={`mt-1.5 ${selectClass}`}>
            {kinds.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
        </label>
        <div className="flex items-end gap-3">
          <label className={`${labelClass} min-w-0 grow`}>
            Drawing until there is a photo
            <select value={drawing} onChange={(event) => setDrawing(event.target.value)} className={`mt-1.5 ${selectClass}`}>
              <option value="">None</option>
              {kinds.map(([id, label]) => (
                <optgroup key={id} label={label}>
                  {drawings.filter((item) => item.kind === id).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                </optgroup>
              ))}
            </select>
          </label>
          <IngredientPicture ingredient={{ drawing: drawing || null, photos: [] }} className="h-12 w-12 shrink-0" />
        </div>
        <div className="flex flex-wrap items-center gap-3 sm:col-span-3">
          <Button type="submit" disabled={!name.trim()}>
            {ingredient ? "Save details" : "Add ingredient"}
          </Button>
          {ingredient && !inUse && !confirming ? (
            <Button variant="ghost" onClick={() => setConfirming(true)}>Remove ingredient</Button>
          ) : null}
          {confirming ? (
            <>
              <span className="text-sm text-primary">Remove it and its photos?</span>
              <Button variant="secondary" onClick={remove}>Remove</Button>
              <Button variant="ghost" onClick={() => setConfirming(false)}>Keep it</Button>
            </>
          ) : null}
          <SaveMessage message={message} />
        </div>
      </fieldset>
    </form>
  );
}
