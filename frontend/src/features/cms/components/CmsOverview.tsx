import Link from "next/link";
import { Card } from "@/src/components/ui/Card";
import type { ApiRestaurantSummary } from "@/src/features/restaurants/types/restaurantApi.types";
import { orderingSettingsPath, restaurantOrdersPath } from "@/src/features/orders/services/staffOrderService";
import type { RestaurantOrdering, StaffOrder } from "@/src/features/orders/types/order.types";
import { isApiError } from "@/src/lib/api/errors";
import { restaurantPricesPath } from "../services/catalogAdminService";
import { requireStaff, staffRequest } from "../services/staffSession.server";
import type { RestaurantPrices } from "../types/catalogAdmin.types";
import { loadRestaurantPicker } from "./RestaurantPicker";

/** Each restaurant takes up to three API calls. */
const SHOWN = 8;

type Fact = { label: string; text: string; href: string; alert?: boolean };

/** One failed call leaves its fact out; it must not take the page down. */
async function optional<T>(request: Promise<T>): Promise<T | null> {
  try {
    return await request;
  } catch (error) {
    if (isApiError(error)) return null;
    throw error;
  }
}

async function loadFacts(restaurant: ApiRestaurantSummary, isAdmin: boolean): Promise<Fact[]> {
  const [ordering, orders, prices] = await Promise.all([
    optional(staffRequest<RestaurantOrdering>(orderingSettingsPath(restaurant.id))),
    optional(staffRequest<{ items: StaffOrder[] }>(restaurantOrdersPath(restaurant.id), { query: { active: true } })),
    isAdmin ? optional(staffRequest<RestaurantPrices>(restaurantPricesPath(restaurant.id))) : null,
  ]);
  const query = `?restaurant=${encodeURIComponent(restaurant.id)}`;
  const now = Date.now();
  const late = orders?.items.filter((order) => order.status !== "ready" && Date.parse(order.readyAt) < now).length ?? 0;
  const facts: Fact[] = [
    {
      label: "Open orders",
      text: !orders ? "Could not load" : `${orders.items.length}${late > 0 ? `, ${late} late` : ""}`,
      href: `/cms/orders${query}`,
      alert: !orders || late > 0,
    },
    {
      label: "Online ordering",
      text: !ordering ? "Could not load" : !ordering.settings ? "Not set up" : ordering.settings.acceptsOrders ? "On" : "Off",
      href: `/cms/restaurants${query}`,
      alert: !ordering,
    },
  ];
  if (isAdmin) {
    const soldOut = prices?.items.filter((item) => item.productStatus === "active" && item.price !== null && !item.available);
    facts.push({
      label: "Sold out",
      text: !soldOut ? "No menu loaded" : soldOut.length === 0 ? "Nothing" : `${soldOut.length} ${soldOut.length === 1 ? "item" : "items"}`,
      href: `/cms/pricing${query}`,
    });
  }
  return facts;
}

export async function CmsOverview() {
  const staff = await requireStaff();
  const { restaurants } = await loadRestaurantPicker({});
  const isAdmin = staff.role === "admin";
  const shown = await Promise.all(
    restaurants.items.slice(0, SHOWN).map(async (restaurant) => ({ restaurant, facts: await loadFacts(restaurant, isAdmin) })),
  );

  if (shown.length === 0) {
    return (
      <Card className="p-6 text-sm text-secondary">
        There are no restaurants yet.{" "}
        {isAdmin ? <Link href="/cms/restaurants/new" className="font-bold text-brand">Add a restaurant</Link> : null}
      </Card>
    );
  }

  return (
    <>
      <Card className="divide-y divide-border">
        {shown.map(({ restaurant, facts }) => (
          <section key={restaurant.id} aria-label={restaurant.name} className="grid gap-4 p-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] md:items-center">
            <div>
              <h2 className="font-bold text-primary">{restaurant.name}</h2>
              <p className="mt-0.5 text-sm text-secondary">
                {restaurant.addressLine}, {restaurant.city}. {restaurant.status === "open" ? "Open" : "Closed"}
              </p>
            </div>
            <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              {facts.map(({ label, text, href, alert }) => (
                <div key={label}>
                  <dt className="text-sm text-secondary">{label}</dt>
                  <dd>
                    <Link
                      href={href}
                      className={`inline-flex min-h-11 items-center font-bold tabular-nums underline decoration-border underline-offset-4 hover:decoration-current lg:min-h-8 ${alert ? "text-error" : "text-primary"}`}
                    >
                      {text}
                    </Link>
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </Card>
      {restaurants.total > shown.length ? (
        <p className="mt-3 text-sm text-secondary">
          Showing {shown.length} of {restaurants.total}. Find the others under{" "}
          <Link href="/cms/restaurants" className="font-bold text-brand">Restaurants</Link>.
        </p>
      ) : null}
    </>
  );
}
