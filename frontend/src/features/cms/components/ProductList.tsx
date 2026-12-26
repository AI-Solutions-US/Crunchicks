"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Card } from "@/src/components/ui/Card";
import { Input } from "@/src/components/ui/Input";
import type { Catalog } from "../types/catalogAdmin.types";
import type { CmsPhoto } from "../types/photos.types";
import { ProductPicture } from "./ProductPicture";

/** Every product on the current menu, hidden ones on request. */
export function ProductList({ catalog, photos }: { catalog: Catalog; photos: CmsPhoto[] }) {
  const [query, setQuery] = useState("");
  const [showHidden, setShowHidden] = useState(false);
  const [onlyWithoutPhoto, setOnlyWithoutPhoto] = useState(false);
  const categories = useMemo(
    () => new Map(catalog.categories.map((category) => [category.id, category.name])),
    [catalog.categories],
  );
  const photoOf = useMemo(
    () => new Map(photos.filter((photo) => photo.targetType === "product").map((photo) => [photo.targetId, photo])),
    [photos],
  );
  const hiddenCount = catalog.products.filter((product) => product.status === "hidden").length;
  const term = query.trim().toLowerCase();
  const listed = catalog.products.filter((product) => showHidden || product.status !== "hidden");
  const withoutPhotoCount = listed.filter((product) => !photoOf.has(product.productId)).length;
  const products = listed.filter(
    (product) =>
      (!onlyWithoutPhoto || !photoOf.has(product.productId)) &&
      (!term ||
        product.name.toLowerCase().includes(term) ||
        (categories.get(product.categoryId) ?? "").toLowerCase().includes(term)),
  );

  const sections = catalog.categories
    .map((category) => ({ category, items: products.filter((product) => product.categoryId === category.id) }))
    .filter((section) => section.items.length > 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <label className="min-w-56 grow sm:max-w-sm">
          <span className="sr-only">Search products</span>
          <Input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by name or category" />
        </label>
        <label className="flex min-h-11 items-center gap-2 text-sm text-primary">
          <input type="checkbox" checked={showHidden} onChange={(event) => setShowHidden(event.target.checked)} className="h-5 w-5" />
          Show hidden ({hiddenCount})
        </label>
        <label className="flex min-h-11 items-center gap-2 text-sm text-primary">
          <input type="checkbox" checked={onlyWithoutPhoto} onChange={(event) => setOnlyWithoutPhoto(event.target.checked)} className="h-5 w-5" />
          Without a photo ({withoutPhotoCount})
        </label>
        <Link
          href="/cms/products/new"
          className="inline-flex min-h-11 items-center rounded-[var(--control-radius)] bg-brand px-5 text-sm font-bold text-white hover:bg-brand-dark sm:ml-auto"
        >
          Add product
        </Link>
      </div>
      <Card className="overflow-hidden">
        {sections.map(({ category, items }) => (
          <section key={category.id} aria-labelledby={`category-${category.id}`} className="border-t border-border first:border-t-0">
            <h2 id={`category-${category.id}`} className="flex justify-between bg-surface px-5 py-2 text-sm font-bold text-primary">
              {category.name}
              <span className="font-normal tabular-nums text-secondary">{items.length}</span>
            </h2>
            <ul className="divide-y divide-border">
              {items.map((product) => (
                <li key={product.productId}>
                  <Link
                    href={`/cms/products/${encodeURIComponent(product.productId)}`}
                    className="flex min-h-16 items-center gap-4 px-5 py-2 hover:bg-surface"
                  >
                    <ProductPicture
                      name={product.name}
                      photo={photoOf.get(product.productId) ?? null}
                      className={`h-12 w-12 shrink-0 rounded-lg ${product.status === "hidden" ? "opacity-50 grayscale" : ""}`}
                    />
                    <span className="min-w-0 grow sm:grid sm:grid-cols-2 sm:gap-4">
                      <span className="block text-sm font-bold text-primary">{product.name}</span>
                      <span className="block truncate text-sm text-secondary">
                        {product.variants.map((variant) => variant.name).join(", ")}
                      </span>
                    </span>
                    {product.status === "hidden" ? <span className="text-sm text-secondary">Hidden</span> : null}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
        {products.length === 0 ? <p className="p-5 text-sm text-secondary">No products match.</p> : null}
      </Card>
    </div>
  );
}
