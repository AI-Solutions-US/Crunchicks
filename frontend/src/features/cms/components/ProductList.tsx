"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Card } from "@/src/components/ui/Card";
import { Input } from "@/src/components/ui/Input";
import type { Catalog } from "../types/catalogAdmin.types";

/** Every product on the current menu, hidden ones on request. */
export function ProductList({ catalog }: { catalog: Catalog }) {
  const [query, setQuery] = useState("");
  const [showHidden, setShowHidden] = useState(false);
  const categories = useMemo(
    () => new Map(catalog.categories.map((category) => [category.id, category.name])),
    [catalog.categories],
  );
  const hiddenCount = catalog.products.filter((product) => product.status === "hidden").length;
  const term = query.trim().toLowerCase();
  const products = catalog.products.filter(
    (product) =>
      (showHidden || product.status !== "hidden") &&
      (!term ||
        product.name.toLowerCase().includes(term) ||
        (categories.get(product.categoryId) ?? "").toLowerCase().includes(term)),
  );

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border p-5">
        <div>
          <h2 className="text-2xl font-bold text-primary">Products</h2>
          <p className="mt-2 text-sm text-secondary">
            Changes go live immediately. A menu import replaces everything here.
          </p>
        </div>
        <Link
          href="/cms/products/new"
          className="inline-flex min-h-11 items-center rounded-full bg-brand px-5 text-sm font-bold text-white hover:bg-brand-dark"
        >
          Add product
        </Link>
      </div>
      <div className="flex flex-wrap items-center gap-4 border-b border-border p-5">
        <label className="grow text-sm font-bold text-primary">
          <span className="sr-only">Search products</span>
          <Input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by name or category" />
        </label>
        <label className="flex items-center gap-2 text-sm text-primary">
          <input type="checkbox" checked={showHidden} onChange={(event) => setShowHidden(event.target.checked)} className="h-5 w-5" />
          Show hidden ({hiddenCount})
        </label>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead className="bg-surface text-secondary">
            <tr>
              <th className="px-5 py-3 font-bold">Product</th>
              <th className="px-5 py-3 font-bold">Category</th>
              <th className="px-5 py-3 font-bold">Variants</th>
              <th className="px-5 py-3 font-bold">Status</th>
            </tr>
          </thead>
          <tbody>
            {products.map((product) => (
              <tr key={product.productId} className="border-t border-border">
                <td className="px-5 py-4">
                  <Link href={`/cms/products/${encodeURIComponent(product.productId)}`} className="font-bold text-primary hover:text-brand">
                    {product.name}
                  </Link>
                </td>
                <td className="px-5 py-4 text-primary">{categories.get(product.categoryId) ?? "—"}</td>
                <td className="px-5 py-4 text-primary">{product.variants.map((variant) => variant.name).join(", ")}</td>
                <td className={`px-5 py-4 ${product.status === "hidden" ? "text-secondary" : "text-primary"}`}>
                  {product.status === "hidden" ? "Hidden" : "Shown"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {products.length === 0 ? <p className="p-5 text-sm text-secondary">No products match.</p> : null}
      </div>
    </Card>
  );
}
