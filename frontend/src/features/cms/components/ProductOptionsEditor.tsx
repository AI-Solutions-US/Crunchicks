"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, type FormEvent } from "react";
import { Button } from "@/src/components/ui/Button";
import { Card } from "@/src/components/ui/Card";
import { Input } from "@/src/components/ui/Input";
import { groupHelperText } from "@/src/features/menu/services/menuApiMappers";
import { optionKey } from "../foodStudio";
import { linkChanges, linksOf, pictureOf, unsavedPicks, type Pick } from "../optionPictures";
import { saveProductOptions } from "../services/catalogAdminService";
import { linkOptions } from "../services/foodStudioService";
import type { CatalogOptionGroup, CatalogProduct, OptionGroupInput } from "../types/catalogAdmin.types";
import type { FoodStudio, Ingredient, OptionLink } from "../types/foodStudio.types";
import type { ChoiceList } from "../types/sharedChoices.types";
import { ChoicePicture, PicturePicker } from "./PicturePicker";
import { cmsErrorText } from "./cmsErrorText";

const PRICE_PATTERN = "\\d{1,5}\\.\\d{2}";
const MAX_CHOICES = 50;

type ChoiceRow = {
  key: string;
  optionId: string | null;
  name: string;
  savedName: string | null;
  price: string;
  preselected: boolean;
  /** A picture chosen here and not saved yet. */
  pick: Pick | null;
};

type GroupRow = {
  key: string;
  groupId: string | null;
  title: string;
  min: string;
  max: string;
  variantIds: string[];
  /** The shared list; `choices` are then a copy to look at. */
  listId: string | null;
  choices: ChoiceRow[];
};

type Message = { ok: boolean; text: string } | null;

let rowKey = 0;
function nextKey() {
  rowKey += 1;
  return `row-${rowKey}`;
}

function newChoice(): ChoiceRow {
  return { key: nextKey(), optionId: null, name: "", savedName: null, price: "", preselected: false, pick: null };
}

/** Form rows for stored groups; `copy` drops the IDs so they save as new groups. */
function toRows(groups: CatalogOptionGroup[], variantIds: string[] | null, copy = false): GroupRow[] {
  return groups.map((group) => ({
    key: nextKey(),
    groupId: copy ? null : group.groupId,
    title: group.title,
    min: String(group.minSelect),
    max: String(group.maxSelect),
    variantIds: variantIds ?? group.variantIds,
    listId: group.listId,
    choices: group.options.map((option) => ({
      key: nextKey(),
      optionId: copy ? null : option.optionId,
      name: option.name,
      savedName: copy ? null : option.name,
      price: option.priceAdjustment ?? "",
      preselected: option.defaultSelected,
      pick: null,
    })),
  }));
}

function move<T>(items: T[], index: number, by: number): T[] {
  const target = index + by;
  if (target < 0 || target >= items.length) return items;
  const next = [...items];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

/** The line customers see under the group title, or why the numbers do not work. */
function preview(row: GroupRow): string {
  const minSelect = Number(row.min);
  const maxSelect = Number(row.max);
  if (!Number.isInteger(minSelect) || !Number.isInteger(maxSelect) || maxSelect < 1 || minSelect > maxSelect) {
    return "Max must be at least 1 and not less than min.";
  }
  const required = minSelect > 0;
  const text = groupHelperText({ required, minSelect, maxSelect }) ?? "Required · choose 1";
  return `Customers see: "${text}".`;
}

/**
 * Edit a product's option groups (questions such as "Choose a Sauce") and
 * their choices. One save replaces all of them and is live at once.
 */
export function ProductOptionsEditor({
  releaseId,
  product,
  otherProducts,
  lists,
  studio: loadedStudio,
}: {
  releaseId: string;
  product: CatalogProduct;
  /** Products whose groups can be copied in. */
  otherProducts: CatalogProduct[];
  /** Lists of choices that a question can use. */
  lists: ChoiceList[];
  /** The picture library, and which choice shows which picture. */
  studio: FoodStudio;
}) {
  const router = useRouter();
  const allVariantIds = product.variants.map((variant) => variant.variantId);
  const [groups, setGroups] = useState<GroupRow[]>(() => toRows(product.groups, null));
  // The version this form saves against. The details form above can save too,
  // so follow the page's version as well as this form's own saves.
  const [version, setVersion] = useState(product.updatedAt);
  const [seenVersion, setSeenVersion] = useState(product.updatedAt);
  if (product.updatedAt !== seenVersion) {
    setSeenVersion(product.updatedAt);
    setVersion(product.updatedAt);
  }
  const [copyFrom, setCopyFrom] = useState("");
  const [message, setMessage] = useState<Message>(null);
  const [pending, setPending] = useState(false);
  // What was changed here counts until the page has loaded the library again.
  const [local, setLocal] = useState<{ after: FoodStudio; ingredients: Ingredient[]; links: OptionLink[] | null }>();
  const [picking, setPicking] = useState<{ groupKey: string; choiceKey: string } | null>(null);
  const studio = useMemo((): FoodStudio => {
    if (local?.after !== loadedStudio) return loadedStudio;
    const changed = new Map(local.ingredients.map((item) => [item.id, item]));
    return {
      ...loadedStudio,
      ingredients: [...loadedStudio.ingredients.filter((item) => !changed.has(item.id)), ...local.ingredients],
      links: local.links ?? loadedStudio.links,
    };
  }, [local, loadedStudio]);
  const links = useMemo(() => linksOf(studio.links), [studio.links]);
  const ingredientById = useMemo(() => new Map(studio.ingredients.map((item) => [item.id, item])), [studio.ingredients]);
  const pickingGroup = groups.find((group) => group.key === picking?.groupKey);
  const pickingChoice = pickingGroup?.choices.find((choice) => choice.key === picking?.choiceKey);

  function changeStudio(change: { ingredient?: Ingredient; links?: OptionLink[] }) {
    setLocal((current) => {
      const base = current?.after === loadedStudio ? current : { after: loadedStudio, ingredients: [], links: null };
      const { ingredient } = change;
      return {
        ...base,
        ingredients: ingredient
          ? [...base.ingredients.filter((item) => item.id !== ingredient.id), ingredient]
          : base.ingredients,
        links: change.links ?? base.links,
      };
    });
  }

  /** The same choice may be in several questions; it has one picture. */
  function pickPicture(name: string, ingredientId: string | null) {
    const forKey = optionKey(name);
    setGroups((all) =>
      all.map((group) => ({
        ...group,
        choices: group.choices.map((choice) =>
          optionKey(choice.name) === forKey ? { ...choice, pick: { forKey, ingredientId } } : choice,
        ),
      })),
    );
    setPicking(null);
  }

  function updateGroup(key: string, change: Partial<GroupRow>) {
    setGroups((all) => all.map((group) => (group.key === key ? { ...group, ...change } : group)));
  }

  function updateChoices(key: string, change: (choices: ChoiceRow[]) => ChoiceRow[]) {
    setGroups((all) => all.map((group) => (group.key === key ? { ...group, choices: change(group.choices) } : group)));
  }

  function updateChoice(groupKey: string, choiceKey: string, change: Partial<ChoiceRow>) {
    updateChoices(groupKey, (choices) =>
      choices.map((choice) => (choice.key === choiceKey ? { ...choice, ...change } : choice)),
    );
  }

  /** Takes the choices from a shared list, or keeps a copy of them for this product only. */
  function takeChoicesFrom(group: GroupRow, listId: string | null) {
    const list = lists.find((item) => item.id === listId);
    if (!list) return updateGroup(group.key, { listId: null });
    updateGroup(group.key, {
      listId,
      choices: list.options.map((option) => ({
        ...newChoice(),
        name: option.name,
        savedName: option.name,
        price: option.priceAdjustment ?? "",
      })),
    });
  }

  function addGroup() {
    setGroups((all) => [
      ...all,
      { key: nextKey(), groupId: null, title: "", min: "1", max: "1", variantIds: allVariantIds, listId: null, choices: [newChoice()] },
    ]);
  }

  function copyGroups() {
    const source = otherProducts.find((item) => item.productId === copyFrom);
    if (!source) return;
    setGroups((all) => [...all, ...toRows(source.groups, allVariantIds, true)]);
    setCopyFrom("");
    setMessage({ ok: true, text: `Copied ${source.groups.length} group(s) from ${source.name}. Save to keep them.` });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body: OptionGroupInput[] = groups.map((group) => ({
      groupId: group.groupId,
      title: group.title.trim(),
      minSelect: Number(group.min),
      maxSelect: Number(group.max),
      variantIds: allVariantIds.length === 1 ? allVariantIds : group.variantIds,
      listId: group.listId,
      options: group.listId !== null ? [] : group.choices.map((choice) => ({
        optionId: choice.optionId,
        name: choice.name.trim(),
        priceAdjustment: choice.price.trim() || null,
        defaultSelected: choice.preselected,
      })),
    }));
    const missingVariants = body.find((group) => group.variantIds.length === 0);
    if (missingVariants) {
      setMessage({ ok: false, text: `Choose at least one variant for "${missingVariants.title}".` });
      return;
    }
    setMessage(null);
    setPending(true);
    try {
      const changes = linkChanges(groups.flatMap((group) => (group.listId === null ? group.choices : [])), links);
      const picks = unsavedPicks(changes);
      const saved = await saveProductOptions(product.productId, { releaseId, updatedAt: version, groups: body });
      setVersion(saved.updatedAt);
      const savedRows = toRows(saved.groups, null).map((group) => ({
        ...group,
        choices: group.choices.map((choice) => ({ ...choice, pick: picks.get(optionKey(choice.name)) ?? null })),
      }));
      setGroups(savedRows);
      if (changes.length > 0) {
        try {
          const linked = await linkOptions(changes);
          changeStudio({ links: linked.links });
          setGroups(toRows(saved.groups, null));
        } catch (cause) {
          setMessage({
            ok: false,
            text: `Options saved, but the pictures were not. Save again to retry. ${cmsErrorText(cause)}`,
          });
          // The options did change, and the rest of the page depends on them.
          router.refresh();
          return;
        }
      }
      setMessage({ ok: true, text: "Options saved. Customers see them now." });
      router.refresh();
    } catch (cause) {
      setMessage({ ok: false, text: cmsErrorText(cause) });
    } finally {
      setPending(false);
    }
  }

  const copySources = otherProducts.filter((item) => item.groups.length > 0);

  return (
    <Card className="p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-primary">Options</h2>
          <p className="mt-1 max-w-2xl text-sm text-secondary">
            Questions customers answer when they add this product, such as a sauce or spice level. Extra prices are the
            same at every restaurant.
          </p>
        </div>
        {copySources.length > 0 ? (
          <div className="flex min-w-0 max-w-full flex-wrap items-end gap-2">
            <label className="min-w-0 max-w-full text-sm font-bold text-primary">
              Copy groups from
              <select
                value={copyFrom}
                onChange={(event) => setCopyFrom(event.target.value)}
                disabled={pending}
                className="mt-1.5 block max-w-full min-h-11 rounded-lg border border-border bg-white px-3 text-sm font-normal text-primary"
              >
                <option value="">Choose a product</option>
                {copySources.map((item) => (
                  <option key={item.productId} value={item.productId}>
                    {item.name} ({item.groups.map((group) => group.title).join(", ")})
                  </option>
                ))}
              </select>
            </label>
            <Button variant="secondary" onClick={copyGroups} disabled={pending || !copyFrom}>
              Copy
            </Button>
          </div>
        ) : null}
      </div>

      <form method="post" onSubmit={handleSubmit} className="mt-6">
        <fieldset disabled={pending} className="space-y-4">
          {groups.length === 0 ? <p className="text-sm text-secondary">This product has no options.</p> : null}
          {groups.map((group, groupIndex) => (
            <section
              key={group.key}
              aria-label={`Option group ${group.title || groupIndex + 1}`}
              className="space-y-4 rounded-lg border border-border p-4"
            >
              <div className="flex flex-wrap items-end gap-3">
                <label className="min-w-56 grow text-sm font-bold text-primary">
                  Question
                  <Input
                    value={group.title}
                    onChange={(event) => updateGroup(group.key, { title: event.target.value })}
                    required
                    maxLength={80}
                    placeholder="Choose a Sauce"
                    className="mt-1.5 font-normal"
                  />
                </label>
                <label className="w-24 text-sm font-bold text-primary">
                  Min
                  <Input
                    type="number"
                    min={0}
                    max={MAX_CHOICES}
                    required
                    value={group.min}
                    onChange={(event) => updateGroup(group.key, { min: event.target.value })}
                    className="mt-1.5 font-normal"
                  />
                </label>
                <label className="w-24 text-sm font-bold text-primary">
                  Max
                  <Input
                    type="number"
                    min={1}
                    max={MAX_CHOICES}
                    required
                    value={group.max}
                    onChange={(event) => updateGroup(group.key, { max: event.target.value })}
                    className="mt-1.5 font-normal"
                  />
                </label>
                <div className="flex gap-1">
                  <Button variant="ghost" aria-label={`Move ${group.title || "group"} up`} disabled={groupIndex === 0} onClick={() => setGroups((all) => move(all, groupIndex, -1))}>
                    ↑
                  </Button>
                  <Button
                    variant="ghost"
                    aria-label={`Move ${group.title || "group"} down`}
                    disabled={groupIndex === groups.length - 1}
                    onClick={() => setGroups((all) => move(all, groupIndex, 1))}
                  >
                    ↓
                  </Button>
                  <Button variant="ghost" onClick={() => setGroups((all) => all.filter((item) => item.key !== group.key))}>
                    Remove group
                  </Button>
                </div>
              </div>
              <p className="text-sm text-secondary">
                {preview(group)} Min 0 makes the question optional.
              </p>

              {product.variants.length > 1 ? (
                <fieldset>
                  <legend className="text-sm font-bold text-primary">Asked for</legend>
                  <ul className="mt-2 flex flex-wrap gap-x-6 gap-y-2">
                    {product.variants.map((variant) => (
                      <li key={variant.variantId}>
                        <label className="flex items-center gap-2 text-sm text-primary">
                          <input
                            type="checkbox"
                            checked={group.variantIds.includes(variant.variantId)}
                            onChange={(event) =>
                              updateGroup(group.key, {
                                variantIds: event.target.checked
                                  ? allVariantIds.filter((id) => id === variant.variantId || group.variantIds.includes(id))
                                  : group.variantIds.filter((id) => id !== variant.variantId),
                              })
                            }
                            className="h-5 w-5"
                          />
                          {variant.name}
                        </label>
                      </li>
                    ))}
                  </ul>
                </fieldset>
              ) : null}

              <div>
                {lists.length > 0 ? (
                  <label className="mb-3 block max-w-xs text-sm font-bold text-primary">
                    Choices
                    <select
                      value={group.listId ?? ""}
                      onChange={(event) => takeChoicesFrom(group, event.target.value || null)}
                      className="mt-1.5 block min-h-11 w-full rounded-lg border border-border bg-white px-3 text-sm font-normal text-primary"
                    >
                      <option value="">Only for this product</option>
                      {lists.map((list) => <option key={list.id} value={list.id}>Shared list: {list.name}</option>)}
                    </select>
                  </label>
                ) : (
                  <p className="text-sm font-bold text-primary">Choices</p>
                )}
                {group.listId !== null ? (
                  <p className="max-w-prose text-sm text-primary">
                    {group.choices.map((choice) => (choice.price ? `${choice.name} (+$${choice.price})` : choice.name)).join(", ")}.{" "}
                    <Link href="/cms/choices" className="font-bold text-brand">Change the list</Link>
                  </p>
                ) : (
                <>
                <ul className="mt-2 space-y-2">
                  {group.choices.map((choice, choiceIndex) => (
                    <li key={choice.key} className="flex flex-wrap items-center gap-3">
                      <ChoicePicture
                        name={choice.name}
                        ingredient={ingredientById.get(pictureOf(choice, links) ?? "")}
                        onClick={() => setPicking({ groupKey: group.key, choiceKey: choice.key })}
                      />
                      <label className="min-w-48 grow text-sm text-primary">
                        <span className="sr-only">Choice name</span>
                        <Input
                          value={choice.name}
                          onChange={(event) => updateChoice(group.key, choice.key, { name: event.target.value })}
                          required
                          maxLength={80}
                          placeholder="Choice, such as Ranch"
                        />
                      </label>
                      <label className="w-32 text-sm text-primary">
                        <span className="sr-only">Extra price of {choice.name || "this choice"}</span>
                        <Input
                          value={choice.price}
                          onChange={(event) => updateChoice(group.key, choice.key, { price: event.target.value.trim() })}
                          inputMode="decimal"
                          pattern={PRICE_PATTERN}
                          title="An extra price such as 1.00, or empty for none"
                          placeholder="No extra"
                        />
                      </label>
                      <label className="flex items-center gap-2 text-sm text-primary">
                        <input
                          type="checkbox"
                          checked={choice.preselected}
                          onChange={(event) => updateChoice(group.key, choice.key, { preselected: event.target.checked })}
                          className="h-5 w-5"
                        />
                        Preselected
                      </label>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          aria-label={`Move ${choice.name || "choice"} up`}
                          disabled={choiceIndex === 0}
                          onClick={() => updateChoices(group.key, (choices) => move(choices, choiceIndex, -1))}
                        >
                          ↑
                        </Button>
                        <Button
                          variant="ghost"
                          aria-label={`Move ${choice.name || "choice"} down`}
                          disabled={choiceIndex === group.choices.length - 1}
                          onClick={() => updateChoices(group.key, (choices) => move(choices, choiceIndex, 1))}
                        >
                          ↓
                        </Button>
                        <Button
                          variant="ghost"
                          aria-label={`Remove ${choice.name || "choice"}`}
                          disabled={group.choices.length === 1}
                          onClick={() => updateChoices(group.key, (choices) => choices.filter((item) => item.key !== choice.key))}
                        >
                          ×
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
                <Button
                  variant="secondary"
                  className="mt-3"
                  disabled={group.choices.length >= MAX_CHOICES}
                  onClick={() => updateChoices(group.key, (choices) => [...choices, newChoice()])}
                >
                  Add choice
                </Button>
                </>
                )}
              </div>
            </section>
          ))}

          <Button variant="secondary" onClick={addGroup}>
            Add group
          </Button>

          {message ? (
            <p role={message.ok ? "status" : "alert"} className={`text-sm ${message.ok ? "text-primary" : "text-error"}`}>
              {message.text}
            </p>
          ) : null}
          <div>
            <Button type="submit">{pending ? "Saving…" : "Save options"}</Button>
          </div>
        </fieldset>
      </form>
      {pickingGroup && pickingChoice ? (
        <PicturePicker
          key={pickingChoice.key}
          optionName={pickingChoice.name.trim()}
          heading={pickingGroup.title}
          current={pictureOf(pickingChoice, links)}
          studio={studio}
          product={product}
          otherProducts={otherProducts}
          onPick={(ingredientId) => pickPicture(pickingChoice.name, ingredientId)}
          onIngredient={(ingredient) => changeStudio({ ingredient })}
          onClose={() => setPicking(null)}
        />
      ) : null}
    </Card>
  );
}
