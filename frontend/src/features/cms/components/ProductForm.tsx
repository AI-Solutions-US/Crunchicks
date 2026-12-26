"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/src/components/ui/Button";
import { Card } from "@/src/components/ui/Card";
import { Input } from "@/src/components/ui/Input";
import { addProduct } from "../addProduct";
import type { PreparedPhoto } from "../preparePhoto";
import { setProductStatus, updateProduct } from "../services/catalogAdminService";
import type { CatalogCategory, CatalogProduct, CmsRestaurant } from "../types/catalogAdmin.types";
import type { CmsPhoto } from "../types/photos.types";
import { cmsErrorText } from "./cmsErrorText";
import { PhotoField, PhotoStorageOff } from "./PhotoField";
import { ProductPicture } from "./ProductPicture";

const PRICE_PATTERN = "\\d{1,5}\\.\\d{2}";

type VariantRow = {
  key: string;
  variantId?: string;
  name: string;
  price: string;
  available: boolean;
  optionGroups: string[];
};

type Message = { ok: boolean; text: string } | null;

let rowKey = 0;
function newRow(name = ""): VariantRow {
  rowKey += 1;
  return { key: `new-${rowKey}`, name, price: "", available: true, optionGroups: [] };
}

function categoryName(categories: CatalogCategory[], id: string) {
  return categories.find((category) => category.id === id)?.name ?? "";
}

/**
 * Add a product, or edit one. Options such as sauce choices are kept as they
 * are; they are edited in `ProductOptionsEditor` or by CSV import.
 */
export function ProductForm({
  releaseId,
  categories,
  restaurants = [],
  product,
  photo = null,
  storageReady = false,
}: {
  releaseId: string;
  categories: CatalogCategory[];
  /** Restaurants on the menu; only used when adding a product. */
  restaurants?: CmsRestaurant[];
  product?: CatalogProduct;
  /** The saved photo; it is edited in `PhotoEditor`. */
  photo?: CmsPhoto | null;
  /** Whether a new product can have a photo. */
  storageReady?: boolean;
}) {
  const router = useRouter();
  const [current, setCurrent] = useState(product);
  const [rows, setRows] = useState<VariantRow[]>(() =>
    product
      ? product.variants.map((variant) => ({
          key: variant.variantId,
          variantId: variant.variantId,
          name: variant.name,
          price: "",
          available: true,
          optionGroups: variant.optionGroups,
        }))
      : [newRow("Regular")],
  );
  const [selected, setSelected] = useState<Set<string>>(() => new Set(restaurants.map((r) => r.id)));
  const [message, setMessage] = useState<Message>(null);
  const [pending, setPending] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newPhoto, setNewPhoto] = useState<PreparedPhoto | null>(null);
  const [readingPhoto, setReadingPhoto] = useState(false);

  function updateRow(key: string, change: Partial<VariantRow>) {
    setRows((all) => all.map((row) => (row.key === key ? { ...row, ...change } : row)));
  }

  /** An action that leaves the page answers "leaving", so the form stays locked until then. */
  async function run(action: () => Promise<void | "leaving">) {
    setMessage(null);
    setPending(true);
    try {
      if ((await action()) === "leaving") return;
    } catch (cause) {
      setMessage({ ok: false, text: cmsErrorText(cause) });
    }
    setPending(false);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const details = {
      releaseId,
      name: String(form.get("name")).trim(),
      description: String(form.get("description") ?? "").trim(),
      categoryName: String(form.get("categoryName")).trim(),
    };
    await run(async () => {
      if (!current) {
        const allSelected = selected.size === restaurants.length;
        const added = await addProduct(
          {
            ...details,
            variants: rows.map(({ name, price, available }) => ({ name: name.trim(), price, available })),
            restaurantIds: allSelected ? undefined : [...selected],
          },
          newPhoto,
        );
        const failed = added.photo === "failed" ? "&photo=failed" : "";
        router.push(`/cms/products/${encodeURIComponent(added.productId)}?created=1${failed}`);
        return "leaving";
      }
      const saved = await updateProduct(current.productId, {
        ...details,
        updatedAt: current.updatedAt,
        displayOrder: Number(form.get("displayOrder")),
        variants: rows.map((row) =>
          row.variantId
            ? { variantId: row.variantId, name: row.name.trim() }
            : { name: row.name.trim(), price: row.price, available: row.available },
        ),
      });
      setCurrent(saved);
      setRows(
        saved.variants.map((variant) => ({
          key: variant.variantId,
          variantId: variant.variantId,
          name: variant.name,
          price: "",
          available: true,
          optionGroups: variant.optionGroups,
        })),
      );
      setMessage({ ok: true, text: "Saved." });
      router.refresh();
    });
  }

  async function toggleVisibility() {
    if (!current) return;
    await run(async () => {
      const next = current.status === "hidden" ? "active" : "hidden";
      const saved = await setProductStatus(current, releaseId, next);
      setCurrent(saved);
      setMessage({ ok: true, text: next === "hidden" ? "Hidden from the storefront." : "Shown on the storefront." });
      router.refresh();
    });
  }

  return (
    <Card className="p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        {current ? (
          <div className="flex items-center gap-4">
            <ProductPicture name={current.name} photo={photo} className="h-20 w-20 shrink-0 rounded-lg bg-surface" />
            <div>
              <h2 className="text-lg font-bold text-primary">{current.name}</h2>
              <p className="mt-1 text-sm text-secondary">
                {current.status === "hidden" ? "Hidden: customers do not see this product." : "Shown on the storefront."}
              </p>
            </div>
          </div>
        ) : (
          <p className="text-sm text-secondary">Set prices per restaurant later under Pricing.</p>
        )}
        {current ? (
          <Button variant="secondary" onClick={toggleVisibility} disabled={pending}>
            {current.status === "hidden" ? "Show on storefront" : "Hide from storefront"}
          </Button>
        ) : null}
      </div>

      <form method="post" onSubmit={handleSubmit} className="mt-6">
        <fieldset disabled={pending} className="space-y-6">
          {current ? null : (
            <section aria-label="Photo">
              {storageReady ? (
                <PhotoField
                  name={newName.trim()}
                  description={newDescription}
                  chosen={newPhoto}
                  onChange={setNewPhoto}
                  onReading={setReadingPhoto}
                  placeholder={<ProductPicture name={newName} photo={null} className="h-full w-full opacity-40 grayscale" />}
                  hint="Optional. Enter the name and description first to make one with AI. For a file, use a sharp photo, at least 800 pixels wide, with the food in the middle."
                />
              ) : (
                <PhotoStorageOff />
              )}
            </section>
          )}
          <div className="grid gap-4 md:grid-cols-2">
            <label className="text-sm font-bold text-primary">
              Name
              <Input
                name="name"
                required
                maxLength={120}
                defaultValue={current?.name}
                onChange={(event) => setNewName(event.target.value)}
                className="mt-1.5 font-normal"
              />
            </label>
            <label className="text-sm font-bold text-primary">
              Category
              <Input
                name="categoryName"
                required
                maxLength={80}
                list="cms-categories"
                defaultValue={current ? categoryName(categories, current.categoryId) : ""}
                className="mt-1.5 font-normal"
              />
              <datalist id="cms-categories">
                {categories.map((category) => <option key={category.id} value={category.name} />)}
              </datalist>
              <span className="mt-1 block text-xs font-normal text-secondary">Pick one, or type a new name to add a category.</span>
            </label>
            <label className="text-sm font-bold text-primary md:col-span-2">
              Description
              <textarea
                name="description"
                maxLength={1000}
                rows={3}
                defaultValue={current?.description}
                onChange={(event) => setNewDescription(event.target.value)}
                className="mt-1.5 w-full rounded-lg border border-border bg-white px-4 py-3 text-base font-normal text-primary focus:border-brand"
              />
            </label>
            {current ? (
              <label className="text-sm font-bold text-primary">
                Position in the menu
                <Input name="displayOrder" type="number" min={0} max={100000} required defaultValue={current.displayOrder} className="mt-1.5 font-normal" />
              </label>
            ) : null}
          </div>

          <div>
            <p className="text-sm font-bold text-primary">Variants</p>
            <p className="mt-1 text-sm text-secondary">
              {current
                ? "Rename variants here. A new variant needs a price and is sold where the product is already sold."
                : "For example Regular, or 6 pc and 12 pc. Each price applies to every chosen restaurant."}
            </p>
            <ul className="mt-3 space-y-3">
              {rows.map((row) => (
                <li key={row.key} className="flex flex-wrap items-end gap-3">
                  <label className="min-w-48 grow text-sm text-primary">
                    <span className="sr-only">Variant name</span>
                    <Input
                      value={row.name}
                      onChange={(event) => updateRow(row.key, { name: event.target.value })}
                      required
                      maxLength={80}
                      placeholder="Variant name"
                    />
                  </label>
                  {row.variantId ? (
                    <span className="pb-3 text-sm text-secondary">
                      {row.optionGroups.length > 0 ? `Options: ${row.optionGroups.join(", ")}` : "No options"}
                    </span>
                  ) : (
                    <>
                      <label className="w-32 text-sm text-primary">
                        <span className="sr-only">Price</span>
                        <Input
                          value={row.price}
                          onChange={(event) => updateRow(row.key, { price: event.target.value.trim() })}
                          required
                          inputMode="decimal"
                          pattern={PRICE_PATTERN}
                          title="A price such as 5.99"
                          placeholder="5.99"
                        />
                      </label>
                      <label className="flex items-center gap-2 pb-3 text-sm text-primary">
                        <input
                          type="checkbox"
                          checked={row.available}
                          onChange={(event) => updateRow(row.key, { available: event.target.checked })}
                          className="h-5 w-5"
                        />
                        Available
                      </label>
                      {rows.length > 1 ? (
                        <Button variant="ghost" onClick={() => setRows((all) => all.filter((item) => item.key !== row.key))}>
                          Remove
                        </Button>
                      ) : null}
                    </>
                  )}
                </li>
              ))}
            </ul>
            <Button variant="secondary" className="mt-3" onClick={() => setRows((all) => [...all, newRow()])}>
              Add variant
            </Button>
          </div>

          {!current && restaurants.length > 0 ? (
            <div>
              <p className="text-sm font-bold text-primary">Sell at</p>
              <ul className="mt-2 flex flex-wrap gap-x-6 gap-y-2">
                {restaurants.map((restaurant) => (
                  <li key={restaurant.id}>
                    <label className="flex items-center gap-2 text-sm text-primary">
                      <input
                        type="checkbox"
                        checked={selected.has(restaurant.id)}
                        onChange={(event) =>
                          setSelected((all) => {
                            const next = new Set(all);
                            if (event.target.checked) next.add(restaurant.id);
                            else next.delete(restaurant.id);
                            return next;
                          })
                        }
                        className="h-5 w-5"
                      />
                      {restaurant.name}
                    </label>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {message ? (
            <p role={message.ok ? "status" : "alert"} className={`text-sm ${message.ok ? "text-primary" : "text-error"}`}>
              {message.text}
            </p>
          ) : null}
          <Button type="submit" disabled={readingPhoto || (!current && restaurants.length > 0 && selected.size === 0)}>
            {pending ? "Saving…" : current ? "Save" : "Add product"}
          </Button>
        </fieldset>
      </form>
    </Card>
  );
}
