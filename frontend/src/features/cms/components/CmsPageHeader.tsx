"use client";

import { usePathname } from "next/navigation";

/** The most specific path comes first. */
const pages: [path: string, title: string, description: string][] = [
  ["/cms/orders", "Orders", "Open orders, with the one due first at the top."],
  ["/cms/products/new", "Add a product", "It goes live as soon as it is saved."],
  ["/cms/products/", "Edit product", "Changes go live when saved."],
  ["/cms/products", "Products", "Menu items, their sizes, and the choices customers get."],
  ["/cms/pricing", "Pricing", "Prices and sold-out items, per restaurant."],
  ["/cms/import", "Import", "Replace the menu from files, or go back to an earlier one."],
  ["/cms/restaurants/new", "Add a restaurant", "It appears in restaurant search as soon as it is saved."],
  ["/cms/restaurants", "Restaurants", "Address, opening hours, sales tax, and preparation time."],
  ["/cms/rewards", "Rewards", "Points customers earn, and what they get for them."],
  ["/cms/staff", "Staff", "Who can sign in here, and what they may do."],
  ["/cms/activity", "Activity", "Who changed what, and when."],
  ["/cms/account", "Account", "Change your password."],
  ["/cms/choices", "Shared choices", "Sauces, sides, and drinks that many products offer. Change them once, for all."],
  ["/cms/combinations", "Combinations", "Items sold together."],
  ["/cms/images", "Photos", "Pictures of products and categories."],
  ["/cms/ingredients/", "Edit ingredient", "Its name, drawing, and photo."],
  ["/cms/ingredients", "Food Studio", "What each product is made of, and the pictures of its ingredients."],
  ["/cms/promotions", "Promotions", "Where offers appear, and when."],
  ["/cms", "Overview", "What is happening at each restaurant now."],
];

export function CmsPageHeader({ demo }: { demo: boolean }) {
  const pathname = usePathname();
  const page = pages.find(([path]) => pathname.startsWith(path));

  return (
    <header className="mb-6">
      <h1 className="text-2xl font-bold text-primary">{page?.[1] ?? "CMS"}</h1>
      <p className="mt-1 text-sm text-secondary">
        {demo ? "Demo data. Nothing you change here is saved." : page?.[2]}
      </p>
    </header>
  );
}
