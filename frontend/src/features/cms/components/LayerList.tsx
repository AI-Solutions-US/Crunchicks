import { move } from "@dnd-kit/helpers";
import { DragDropProvider } from "@dnd-kit/react";
import { useSortable } from "@dnd-kit/react/sortable";
import Link from "next/link";
import { Button } from "@/src/components/ui/Button";
import { Input } from "@/src/components/ui/Input";
import { photoOf } from "../foodStudio";
import type { Ingredient, RecipePart } from "../types/foodStudio.types";
import { selectClass } from "./IngredientForm";
import { IngredientPicture } from "./IngredientPicture";

export type LayerRow = RecipePart & { id: number };

type LayerListProps = {
  /** From the top of the dish down. */
  rows: LayerRow[];
  ingredients: ReadonlyMap<string, Ingredient>;
  /** What is missing, by row ID. */
  problems: ReadonlyMap<number, string>;
  /** The style places the layers, so their size matters. */
  arranged: boolean;
  onChange: (rows: (current: LayerRow[]) => LayerRow[]) => void;
};

/** The layers of a dish, put in order by dragging or with buttons. */
export function LayerList({ rows, onChange, ...rest }: LayerListProps) {
  return (
    <DragDropProvider
      onDragEnd={(event) => {
        if (!event.canceled) onChange((current) => move(current, event));
      }}
    >
      <ol className="divide-y divide-border border-y border-border">
        {rows.map((row, index) => (
          <Layer key={row.id} row={row} index={index} count={rows.length} onChange={onChange} {...rest} />
        ))}
      </ol>
    </DragDropProvider>
  );
}

function Layer({
  row,
  index,
  count,
  ingredients,
  problems,
  arranged,
  onChange,
}: Omit<LayerListProps, "rows"> & { row: LayerRow; index: number; count: number }) {
  const { ref, handleRef, isDragSource } = useSortable({ id: row.id, index });
  const ingredient = row.ingredientId === null ? undefined : ingredients.get(row.ingredientId);
  const name = row.optionGroup ?? ingredient?.name ?? "Removed ingredient";
  const problem = problems.get(row.id);

  const change = (part: Partial<RecipePart>) =>
    onChange((current) => current.map((item) => (item.id === row.id ? { ...item, ...part } : item)));
  const shift = (by: -1 | 1) =>
    onChange((current) => {
      const next = [...current];
      [next[index], next[index + by]] = [next[index + by], next[index]];
      return next;
    });

  return (
    <li ref={ref} className={`flex flex-wrap items-start gap-2 bg-white py-3 ${isDragSource ? "opacity-60" : ""}`}>
      <button
        ref={handleRef}
        type="button"
        aria-label={`Drag ${name}`}
        className="grid h-12 w-11 shrink-0 cursor-grab touch-none place-items-center rounded-lg text-secondary hover:bg-surface"
      >
        <svg viewBox="0 0 10 16" className="h-4 w-2.5" fill="currentColor" aria-hidden="true">
          {[2, 8, 14].flatMap((y) => [2, 8].map((x) => <circle key={`${x} ${y}`} cx={x} cy={y} r="1.5" />))}
        </svg>
      </button>
      {row.optionGroup === null ? (
        <IngredientPicture ingredient={ingredient ?? { drawing: null, photos: [] }} className="h-12 w-12 shrink-0" />
      ) : (
        <span aria-hidden="true" className="grid h-12 w-12 shrink-0 place-items-center rounded-lg bg-surface text-lg font-bold text-secondary">?</span>
      )}
      <div className="flex min-w-0 grow basis-0 flex-wrap items-center justify-between gap-x-3">
        <p className="min-w-0 text-sm">
          {row.ingredientId === null ? (
            <span className="font-bold text-primary">{name}</span>
          ) : (
            <Link href={`/cms/ingredients/${encodeURIComponent(row.ingredientId)}`} className="font-bold text-primary hover:text-brand">{name}</Link>
          )}
          {problem ? (
            <span className="block text-error">{problem}</span>
          ) : (
            <span className="block text-secondary">
              {row.optionGroup !== null ? "Customer’s choice" : ingredient && photoOf(ingredient, "approved") ? "Has a photo" : "Shown as a drawing"}
            </span>
          )}
        </p>
        <span className="-ml-3 flex whitespace-nowrap">
          <Button variant="ghost" className="px-3" disabled={index === 0} aria-label={`Move ${name} up`} onClick={() => shift(-1)}>Up</Button>
          <Button variant="ghost" className="px-3" disabled={index === count - 1} aria-label={`Move ${name} down`} onClick={() => shift(1)}>Down</Button>
          <Button variant="ghost" className="px-3" aria-label={`Take out ${name}`} onClick={() => onChange((current) => current.filter((item) => item.id !== row.id))}>Take out</Button>
        </span>
      </div>
      <div className="flex basis-full flex-wrap gap-2 sm:pl-[6.75rem]">
        <Input
          value={row.label}
          maxLength={60}
          placeholder={row.optionGroup === null ? name : "Label before a choice"}
          aria-label={`Label for ${name}`}
          onChange={(event) => change({ label: event.target.value })}
          className="min-w-0 basis-40 grow"
        />
        {/* An answer that is not in the dish is beside it anyway. */}
        {row.optionGroup === null ? (
          <select
            value={row.place}
            aria-label={`Place of ${name}`}
            onChange={(event) => change({ place: event.target.value as RecipePart["place"] })}
            className={`${selectClass} basis-32 grow`}
          >
            <option value="stack">In the dish</option>
            <option value="side">Beside it</option>
          </select>
        ) : null}
        {arranged && row.place === "stack" ? (
          <select
            value={row.size}
            aria-label={`Size of ${name}`}
            onChange={(event) => change({ size: event.target.value as RecipePart["size"] })}
            className={`${selectClass} basis-28 grow`}
          >
            <option value="small">Small</option>
            <option value="normal">Normal</option>
            <option value="large">Large</option>
          </select>
        ) : null}
      </div>
    </li>
  );
}
