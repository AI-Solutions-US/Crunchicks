import Link from "next/link";
import { notFound } from "next/navigation";
import { Card } from "@/src/components/ui/Card";
import { menuChoices, photoOf, productNeeds, studioSetup, usesOf, type ProductNeeds } from "../foodStudio";
import { foodStudioPath } from "../services/foodStudioService";
import { requireStaff, staffRequest } from "../services/staffSession.server";
import type { FoodStudio } from "../types/foodStudio.types";
import { BackLink } from "./BackLink";
import { loadCatalog, NoMenu } from "./CmsProducts";
import { IngredientForm } from "./IngredientForm";
import { IngredientList } from "./IngredientList";
import { IngredientPhotoEditor } from "./IngredientPhotoEditor";
import { OptionLinksEditor } from "./OptionLinksEditor";
import { StudioSetupCard } from "./StudioSetupCard";

function needsText({ total, withoutPhoto, unlinked, hasRecipe }: ProductNeeds): string {
  const text = total === 0 ? [] : [withoutPhoto.length === 0 ? "All photos ready" : `${withoutPhoto.length} of ${total} need a photo`];
  if (!hasRecipe) text.push("ingredients not listed");
  if (unlinked.length > 0) text.push(`${unlinked.length} ${unlinked.length === 1 ? "choice" : "choices"} not linked`);
  const line = text.join(", ");
  return line.charAt(0).toUpperCase() + line.slice(1);
}

async function loadStudio() {
  const staff = await requireStaff();
  if (staff.role !== "admin") notFound();
  return Promise.all([loadCatalog(), staffRequest<FoodStudio>(foodStudioPath)]);
}

/** Every ingredient, what each product still needs, and which choice shows what. */
export async function CmsFoodStudio() {
  const [catalog, studio] = await loadStudio();
  if (!catalog) return <NoMenu />;
  const products = catalog.products.filter((product) => product.status !== "hidden");
  const choices = menuChoices(catalog.products);
  const done = studio.ingredients.filter((ingredient) => photoOf(ingredient, "approved")).length;

  return (
    <div className="space-y-6">
      {studio.storageReady ? null : (
        <Card className="p-5 text-sm text-primary">
          Photo storage is not switched on yet, so photos cannot be uploaded. Everything else here works. Turn on R2 in
          the Cloudflare dashboard, then deploy the site again.
        </Card>
      )}
      <StudioSetupCard setup={studioSetup(catalog.products, studio)} />

      <Card className="p-5">
        <h2 className="flex flex-wrap justify-between gap-2 text-lg font-bold text-primary">
          Ingredients
          <span className="text-sm font-normal tabular-nums text-secondary">{done} of {studio.ingredients.length} have a photo</span>
        </h2>
        <p className="mb-4 mt-1 max-w-prose text-sm text-secondary">
          Each is photographed once and used in every product. A new photo shows on the site after you approve it.
        </p>
        <IngredientList ingredients={studio.ingredients} />
        <details className="mt-6 border-t border-border pt-2">
          <summary className="flex min-h-11 cursor-pointer items-center text-sm font-bold text-primary">Add an ingredient</summary>
          <div className="pt-3"><IngredientForm /></div>
        </details>
      </Card>

      <Card>
        <h2 className="p-5 text-lg font-bold text-primary">Products</h2>
        <ul className="divide-y divide-border border-t border-border">
          {products.map((product) => (
            <li key={product.productId}>
              <Link
                href={`/cms/products/${encodeURIComponent(product.productId)}#ingredients`}
                className="flex min-h-12 flex-wrap items-center justify-between gap-x-4 px-5 py-2 text-sm hover:bg-surface"
              >
                <span className="font-bold text-primary">{product.name}</span>
                <span className="text-secondary">{needsText(productNeeds(product, studio))}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Card>

      <Card className="p-5">
        <h2 className="text-lg font-bold text-primary">Choices</h2>
        <p className="mb-2 mt-1 max-w-prose text-sm text-secondary">
          Sauces, sides, drinks, proteins, and toppings customers pick. A link counts for every product with that choice,
          and stays when the menu is imported again. If you rename a choice, link it again.
        </p>
        {choices.length > 0 ? (
          <OptionLinksEditor choices={choices} links={studio.links} ingredients={studio.ingredients} />
        ) : (
          <p className="text-sm text-primary">No product has choices yet.</p>
        )}
      </Card>
    </div>
  );
}

export async function CmsIngredient({ ingredientId }: { ingredientId: string }) {
  const [catalog, studio] = await loadStudio();
  const ingredient = studio.ingredients.find((item) => item.id === ingredientId);
  if (!ingredient) notFound();
  const uses = usesOf(ingredient.id, studio, catalog?.products ?? []);
  // A recipe may belong to a product that is not on the menu now.
  const inUse =
    uses.choices.length > 0 ||
    studio.recipes.some((recipe) => recipe.parts.some((part) => part.ingredientId === ingredient.id));

  return (
    <div className="space-y-4">
      <BackLink href="/cms/ingredients">Food Studio</BackLink>
      <Card className="p-6">
        <h2 className="mb-4 text-lg font-bold text-primary">{ingredient.name}</h2>
        <IngredientForm key={ingredient.id} ingredient={ingredient} inUse={inUse} />
      </Card>
      <Card className="p-6">
        <h2 className="mb-4 text-lg font-bold text-primary">Photo</h2>
        <IngredientPhotoEditor key={ingredient.id} ingredient={ingredient} storageReady={studio.storageReady} />
      </Card>
      <Card className="p-6">
        <h2 className="text-lg font-bold text-primary">Used in</h2>
        {inUse ? (
          <>
            {uses.choices.length > 0 ? <p className="mt-2 text-sm text-primary">Choices: {uses.choices.join(", ")}</p> : null}
            <ul className="mt-2 flex flex-wrap gap-x-5 text-sm">
              {uses.products.map((product) => (
                <li key={product.productId}>
                  <Link href={`/cms/products/${encodeURIComponent(product.productId)}#ingredients`} className="inline-flex min-h-11 items-center font-bold text-brand">
                    {product.name}
                  </Link>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="mt-2 text-sm text-secondary">Nothing yet. Add it to a product or link a choice to it.</p>
        )}
      </Card>
    </div>
  );
}
