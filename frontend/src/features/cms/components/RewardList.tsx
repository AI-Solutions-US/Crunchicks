"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/src/components/ui/Button";
import { Card } from "@/src/components/ui/Card";
import { Input } from "@/src/components/ui/Input";
import { orderAfterMove, spendNeeded } from "../rewardList";
import { addReward, reorderRewards, saveReward } from "../services/rewardsService";
import type { CatalogProduct } from "../types/catalogAdmin.types";
import type { CmsPhoto } from "../types/photos.types";
import type { Reward, RewardsOverview } from "../types/rewards.types";
import { selectClass } from "./IngredientForm";
import { ProductPicture } from "./ProductPicture";
import { SaveMessage } from "./SaveMessage";
import { useSave } from "./useSave";

type Menu = {
  products: CatalogProduct[];
  prices: RewardsOverview["prices"];
  photos: CmsPhoto[];
  pointsPerDollar: number;
};

function priceOf({ prices }: Menu, productId: string, variantId: string) {
  return prices.find((price) => price.productId === productId && price.variantId === variantId)?.amount;
}

/** Why customers do not see a reward, or null when nothing on the menu stops it. */
function menuProblem(menu: Menu, { productId, variantId }: Reward): string | null {
  const product = menu.products.find((item) => item.productId === productId);
  if (!product?.variants.some((variant) => variant.variantId === variantId)) return "No longer on the menu";
  if (product.status === "hidden") return "The product is hidden";
  return priceOf(menu, productId, variantId) ? null : "No restaurant sells it";
}

export function RewardList({ rewards, ...menu }: Menu & { rewards: Reward[] }) {
  const { busy, message, save } = useSave();
  const [open, setOpen] = useState<string | null>(null);
  const levels = [...new Set(rewards.map((reward) => reward.points))];

  function move(id: string, by: -1 | 1) {
    void save(async () => {
      await reorderRewards(orderAfterMove(rewards, id, by));
      return "Moved.";
    });
  }

  return (
    <Card className="p-5">
      <h2 className="text-lg font-bold text-primary">Rewards</h2>
      <p className="mt-1 max-w-prose text-sm text-secondary">
        What customers get for their points. Rewards with the same points are shown together.
      </p>

      {levels.map((points) => {
        const level = rewards.filter((reward) => reward.points === points);
        return (
          <section key={points} aria-label={`${points} points`} className="mt-6">
            <h3 className="border-b border-border pb-2 text-sm font-bold text-primary">
              {points} points
              <span className="ml-2 font-normal text-secondary">
                Free after spending {spendNeeded(points, menu.pointsPerDollar)}
              </span>
            </h3>
            <ul className="divide-y divide-border">
              {level.map((reward, index) => {
                const product = menu.products.find((item) => item.productId === reward.productId);
                const size = product?.variants.find((variant) => variant.variantId === reward.variantId);
                const name = product?.name ?? reward.productId;
                const price = priceOf(menu, reward.productId, reward.variantId);
                const problem = menuProblem(menu, reward);
                return (
                  <li key={reward.id} className="py-3">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                      <ProductPicture
                        name={name}
                        photo={menu.photos.find((photo) => photo.targetId === reward.productId) ?? null}
                        className="h-14 w-14 shrink-0 rounded-lg bg-surface"
                      />
                      <div className="min-w-0 flex-1 basis-48 text-sm">
                        <p className="font-bold text-primary">{size && product && product.variants.length > 1 ? `${name}, ${size.name}` : name}</p>
                        <p className="text-secondary">
                          {price ? `Normally $${price}` : null}
                        </p>
                        {problem ? <p className="text-error">{problem}. Customers do not see it.</p> : null}
                        {!reward.published ? <p className="font-bold text-secondary">Hidden</p> : null}
                      </div>
                      <div className="flex">
                        {level.length > 1 ? (
                          <>
                            <Button variant="ghost" aria-label={`Move ${name} up`} disabled={busy || index === 0} onClick={() => move(reward.id, -1)}>↑</Button>
                            <Button variant="ghost" aria-label={`Move ${name} down`} disabled={busy || index === level.length - 1} onClick={() => move(reward.id, 1)}>↓</Button>
                          </>
                        ) : null}
                        <Button
                          variant="ghost"
                          aria-label={`Edit ${name}`}
                          aria-expanded={open === reward.id}
                          onClick={() => setOpen(open === reward.id ? null : reward.id)}
                        >
                          Edit
                        </Button>
                      </div>
                    </div>
                    {open === reward.id ? (
                      <RewardForm key={reward.updatedAt} menu={menu} reward={reward} rewards={rewards} onDone={() => setOpen(null)} />
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
      {rewards.length === 0 ? <p className="mt-4 text-sm text-primary">There are no rewards yet.</p> : null}
      <SaveMessage message={message} />

      <div className="mt-6">
        {open === "new" ? (
          <RewardForm menu={menu} rewards={rewards} onDone={() => setOpen(null)} />
        ) : (
          <Button variant="secondary" onClick={() => setOpen("new")}>Add a reward</Button>
        )}
      </div>
    </Card>
  );
}

/** Edits a reward, or adds one when there is none. */
function RewardForm({ menu, reward, rewards, onDone }: { menu: Menu; reward?: Reward; rewards: Reward[]; onDone: () => void }) {
  const { busy, message, save } = useSave();
  const [productId, setProductId] = useState(reward?.productId ?? "");
  const [variantId, setVariantId] = useState(reward?.variantId ?? "");
  const [points, setPoints] = useState(reward ? String(reward.points) : "");
  const [published, setPublished] = useState(reward?.published ?? true);
  const product = menu.products.find((item) => item.productId === productId);
  const choices = menu.products
    .filter((item) => item.status === "active" || item.productId === reward?.productId)
    .sort((left, right) => left.name.localeCompare(right.name));
  const price = priceOf(menu, productId, variantId);
  const amount = Number(points);
  const taken = rewards.some((other) => other.id !== reward?.id && other.productId === productId && other.variantId === variantId);

  function submit(event: FormEvent) {
    event.preventDefault();
    void save(async () => {
      const input = { productId, variantId, points: amount, published };
      await (reward ? saveReward(reward, input) : addReward(input));
      onDone();
      return "Saved.";
    });
  }

  return (
    <form onSubmit={submit} aria-label={reward ? "Edit reward" : "New reward"} className="mt-3 rounded-lg bg-surface p-4">
      <fieldset disabled={busy} className="min-w-0 space-y-4">
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="block text-sm font-bold text-primary">
            Product
            <select
              value={productId}
              required
              onChange={(event) => {
                const next = menu.products.find((item) => item.productId === event.target.value);
                setProductId(event.target.value);
                setVariantId(next?.variants[0]?.variantId ?? "");
              }}
              className={`mt-1.5 ${selectClass}`}
            >
              {product ? null : <option value={productId}>{productId || "Choose a product"}</option>}
              {choices.map((item) => <option key={item.productId} value={item.productId}>{item.name}</option>)}
            </select>
          </label>
          <label className="block text-sm font-bold text-primary">
            Size
            <select value={variantId} required disabled={!product} onChange={(event) => setVariantId(event.target.value)} className={`mt-1.5 ${selectClass}`}>
              {product?.variants.some((variant) => variant.variantId === variantId) ? null : <option value={variantId}>Choose a size</option>}
              {product?.variants.map((variant) => <option key={variant.variantId} value={variant.variantId}>{variant.name}</option>)}
            </select>
          </label>
          <label className="block text-sm font-bold text-primary">
            Points needed
            <Input type="number" required min={1} max={100000} step={1} value={points} onChange={(event) => setPoints(event.target.value)} className="mt-1.5 font-normal" />
          </label>
        </div>
        <p className="text-sm text-secondary" aria-live="polite">
          {taken
            ? "There is already a reward for this product and size."
            : price && amount > 0
              ? `Customers get this free after spending ${spendNeeded(amount, menu.pointsPerDollar)} on orders. It normally costs $${price}.`
              : "Choose a product and points to see how much customers spend before they get it free."}
        </p>
        <label className="flex min-h-11 w-fit items-center gap-3 text-sm font-bold text-primary">
          <input type="checkbox" checked={published} onChange={(event) => setPublished(event.target.checked)} className="h-5 w-5 accent-brand" />
          Show to customers
        </label>
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={taken}>{busy ? "Saving…" : reward ? "Save reward" : "Add reward"}</Button>
          <Button variant="ghost" onClick={onDone}>Cancel</Button>
          <SaveMessage message={message} />
        </div>
      </fieldset>
    </form>
  );
}
