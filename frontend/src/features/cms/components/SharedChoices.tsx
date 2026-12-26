"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Button } from "@/src/components/ui/Button";
import { Card } from "@/src/components/ui/Card";
import { Input } from "@/src/components/ui/Input";
import { addChoiceList, removeChoiceList, saveChoiceList } from "../services/sharedChoicesService";
import type { ListSuggestion } from "../sharedChoices";
import type { ChoiceList, ChoiceListInput } from "../types/sharedChoices.types";
import { SaveMessage } from "./SaveMessage";
import { useSave } from "./useSave";

const MAX_CHOICES = 50;

type Row = { key: number; optionId: string | null; name: string; price: string };

function toRows(options: ChoiceListInput["options"]): Row[] {
  return options.map((option, key) => ({ key, optionId: option.optionId, name: option.name, price: option.priceAdjustment ?? "" }));
}

function toInput(name: string, rows: Row[]): ChoiceListInput {
  return {
    name: name.trim(),
    options: rows.map((row) => ({ optionId: row.optionId, name: row.name.trim(), priceAdjustment: row.price.trim() || null })),
  };
}

function countText(count: number, one: string, many: string) {
  return `${count} ${count === 1 ? one : many}`;
}

export function SharedChoices({
  releaseId,
  lists,
  suggestions,
}: {
  releaseId: string;
  lists: ChoiceList[];
  suggestions: ListSuggestion[];
}) {
  const [adding, setAdding] = useState(false);

  return (
    <div className="space-y-6">
      {suggestions.length > 0 ? (
        <Card className="p-5">
          <h2 className="text-lg font-bold text-primary">Choices your products repeat</h2>
          <p className="mb-4 mt-1 max-w-prose text-sm text-secondary">
            These products each keep their own copy of the same choices. Share them, and you change them in one place.
            Customers see no difference.
          </p>
          <ul className="divide-y divide-border border-t border-border">
            {suggestions.map((suggestion) => (
              <Suggestion key={suggestion.key} releaseId={releaseId} suggestion={suggestion} />
            ))}
          </ul>
        </Card>
      ) : null}

      {lists.map((list) => (
        <Card key={list.id} className="px-5">
          <details>
            <summary className="flex min-h-14 cursor-pointer flex-wrap items-center gap-x-3 py-3">
              <span className="text-lg font-bold text-primary">{list.name}</span>
              <span className="text-sm text-secondary">
                {countText(list.options.length, "choice", "choices")} in{" "}
                {countText(new Set(list.uses.map((use) => use.productId)).size, "product", "products")}
              </span>
            </summary>
            <div className="border-t border-border py-5">
              <ListEditor list={list} releaseId={releaseId} />
            </div>
          </details>
        </Card>
      ))}
      {lists.length === 0 && suggestions.length === 0 && !adding ? (
        <p className="text-sm text-primary">There are no shared lists yet.</p>
      ) : null}

      {adding ? (
        <Card className="p-5">
          <ListEditor releaseId={releaseId} onDone={() => setAdding(false)} />
        </Card>
      ) : (
        <Button variant="secondary" onClick={() => setAdding(true)}>Add a list</Button>
      )}
    </div>
  );
}

function Suggestion({ releaseId, suggestion }: { releaseId: string; suggestion: ListSuggestion }) {
  const { busy, message, save } = useSave();
  const [name, setName] = useState(suggestion.name);

  return (
    <li className="py-4">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void save(async () => {
            const { options } = suggestion;
            const list = await addChoiceList({ name: name.trim(), options, releaseId, useWhereSame: true });
            return `${list.name} is now shared.`;
          });
        }}
      >
        <fieldset disabled={busy} className="flex min-w-0 flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <div className="min-w-0 max-w-prose grow basis-72 text-sm">
            <p className="font-bold text-primary">{suggestion.options.map(({ name: choice, priceAdjustment }) => (priceAdjustment ? `${choice} (+$${priceAdjustment})` : choice)).join(", ")}</p>
            <p className="mt-1 text-secondary">
              {countText(suggestion.products.length, "product", "products")}: {suggestion.products.join(", ")}
            </p>
          </div>
          <div className="flex min-w-0 flex-wrap items-end gap-3">
            <label className="block text-sm font-bold text-primary">
              <span className="block">Name of the list</span>
              <Input value={name} required maxLength={80} onChange={(event) => setName(event.target.value)} className="mt-1.5 font-normal sm:w-52" />
            </label>
            <Button type="submit" disabled={!name.trim()}>{busy ? "Sharing…" : "Share"}</Button>
          </div>
        </fieldset>
        <SaveMessage message={message} />
      </form>
    </li>
  );
}

/** Edits a list, or adds one when there is none. */
function ListEditor({ list: initial, releaseId, onDone }: { list?: ChoiceList; releaseId: string; onDone?: () => void }) {
  const { busy, message, save } = useSave();
  const [list, setList] = useState(initial);
  const [name, setName] = useState(list?.name ?? "");
  const [rows, setRows] = useState<Row[]>(() => toRows(list?.options ?? [{ optionId: null, name: "", priceAdjustment: null }]));
  const [confirming, setConfirming] = useState(false);
  const input = toInput(name, rows);
  const changed =
    !list || JSON.stringify(input) !== JSON.stringify(toInput(list.name, toRows(list.options)));
  const products = [...new Map((list?.uses ?? []).map((use) => [use.productId, use.productName]))];

  function change(key: number, value: Partial<Row>) {
    setRows((all) => all.map((row) => (row.key === key ? { ...row, ...value } : row)));
  }

  function move(index: number, by: -1 | 1) {
    setRows((all) => {
      const next = [...all];
      [next[index], next[index + by]] = [next[index + by], next[index]];
      return next;
    });
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    void save(async () => {
      if (list) {
        const saved = await saveChoiceList(list, input);
        setList(saved);
        setRows(toRows(saved.options));
        return "Saved. Customers see it now.";
      }
      await addChoiceList({ ...input, releaseId, useWhereSame: false });
      onDone?.();
      return "Added.";
    });
  }

  return (
    <form onSubmit={submit} aria-label={list ? `List ${list.name}` : "New list"}>
      <fieldset disabled={busy} className="min-w-0 space-y-4">
        <label className="block max-w-sm text-sm font-bold text-primary">
          Name of the list
          <Input value={name} required maxLength={80} placeholder="Sauces" onChange={(event) => setName(event.target.value)} className="mt-1.5 font-normal" />
          <span className="mt-1 block text-xs font-normal text-secondary">Only staff see this name.</span>
        </label>
        <ul className="space-y-2">
          {rows.map((row, index) => (
            <li key={row.key} className="flex flex-wrap items-center gap-2">
              <Input
                aria-label="Choice name"
                value={row.name}
                required
                maxLength={80}
                placeholder="Choice, such as Ranch"
                onChange={(event) => change(row.key, { name: event.target.value })}
                className="min-w-48 flex-1"
              />
              <Input
                aria-label={`Extra price of ${row.name || "this choice"}`}
                value={row.price}
                inputMode="decimal"
                pattern="\d{1,5}\.\d{2}"
                title="An extra price such as 1.00, or empty for none"
                placeholder="No extra"
                onChange={(event) => change(row.key, { price: event.target.value.trim() })}
                className="max-w-28"
              />
              <span className="flex">
                <Button variant="ghost" aria-label={`Move ${row.name || "choice"} up`} disabled={index === 0} onClick={() => move(index, -1)}>↑</Button>
                <Button variant="ghost" aria-label={`Move ${row.name || "choice"} down`} disabled={index === rows.length - 1} onClick={() => move(index, 1)}>↓</Button>
                <Button variant="ghost" aria-label={`Remove ${row.name || "choice"}`} disabled={rows.length === 1} onClick={() => setRows((all) => all.filter((item) => item.key !== row.key))}>×</Button>
              </span>
            </li>
          ))}
        </ul>
        <Button
          variant="secondary"
          disabled={rows.length >= MAX_CHOICES}
          onClick={() => setRows((all) => [...all, { key: Math.max(...all.map((row) => row.key)) + 1, optionId: null, name: "", price: "" }])}
        >
          Add choice
        </Button>

        {list ? (
          <p className="max-w-prose text-sm text-secondary">
            {products.length > 0 ? (
              <>
                A change counts in{" "}
                {products.map(([id, productName], index) => (
                  <span key={id}>
                    {index > 0 ? ", " : ""}
                    <Link href={`/cms/products/${encodeURIComponent(id)}`} className="font-bold text-brand">{productName}</Link>
                  </span>
                ))}
                .
              </>
            ) : (
              "No product uses it yet. Choose it in the options of a product."
            )}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={!changed}>{busy ? "Saving…" : list ? "Save list" : "Add list"}</Button>
          {list && products.length === 0 ? (
            confirming ? (
              <>
                <span className="text-sm text-primary">Remove this list?</span>
                <Button
                  variant="secondary"
                  onClick={() => void save(async () => {
                    await removeChoiceList(list);
                    return "Removed.";
                  })}
                >
                  Remove
                </Button>
                <Button variant="ghost" onClick={() => setConfirming(false)}>Keep it</Button>
              </>
            ) : (
              <Button variant="ghost" onClick={() => setConfirming(true)}>Remove list</Button>
            )
          ) : null}
          {list ? null : <Button variant="ghost" onClick={onDone}>Cancel</Button>}
          <SaveMessage message={message} />
        </div>
      </fieldset>
    </form>
  );
}
