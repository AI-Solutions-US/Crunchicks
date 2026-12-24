import Link from "next/link";
import { DishPicture } from "@/src/components/shared/DishPicture";
import { AddToBagButton } from "@/src/features/cart/components/AddToBagButton";
import type { MenuItem } from "../types/menu.types";

export function MenuPickerCard({ item }: { item: MenuItem }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="relative h-40 shrink-0 md:h-56">
        <DishPicture
          photo={item.photo}
          sizes="(min-width: 768px) 40rem, 100vw"
          eager
          variant={item.art}
          className="h-full w-full bg-white"
        />
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-5 pt-4 md:px-8">
        <h1
          id="menu-picker-title"
          className="text-center text-2xl font-bold text-primary md:text-[30px]"
        >
          {item.name}
        </h1>

        <section className="mt-6">
          <h2 className="text-lg font-bold text-primary">Description</h2>
          <p className="mt-2 text-sm leading-6 text-secondary">
            {item.description}
          </p>
        </section>

        <section className="mt-6 border-t border-border pt-6">
          <h2 className="text-lg font-bold text-primary">
            Additional Information
          </h2>
          <p className="mt-2 text-sm leading-6 text-secondary">
            Prices and availability can differ between restaurants. Your
            order may look different from the picture.
          </p>
          <p className="mt-3 text-sm leading-6 text-secondary">
            2,000 calories a day is used for general nutrition advice, but
            calorie needs vary.{" "}
            <Link
              href="/nutritional-information"
              className="font-bold text-brand underline"
            >
              For additional nutrition or allergen information, click here.
            </Link>
          </p>
        </section>
      </div>

      <div className="shrink-0 border-t border-border bg-white px-5 py-4 md:px-8">
        <p className="mb-4 text-center text-2xl font-bold text-primary">
          ${item.price.toFixed(2)}
        </p>
        <div className="flex flex-col gap-6">
          <AddToBagButton
            item={{
              menuItemId: item.id,
              name: item.name,
              description: item.description,
              unitPrice: item.price,
              art: item.art,
              photo: item.photo,
            }}
          />
          <Link
            href="/store-locator?callbackUrl=/menu"
            className="flex min-h-12 w-full items-center justify-center rounded-full border border-brand text-sm font-bold text-brand transition-colors hover:bg-cream"
          >
            Check Price &amp; Availability
          </Link>
        </div>
      </div>
    </div>
  );
}
