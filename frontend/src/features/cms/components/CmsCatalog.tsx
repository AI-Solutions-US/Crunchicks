import { getRestaurantMenu } from "@/src/features/menu/services/menuService";
import { isApiError } from "@/src/lib/api/errors";
import { requireStaff } from "../services/staffSession.server";
import { CmsTable } from "./CmsTable";
import { loadRestaurantPicker, RestaurantPicker, type RestaurantSelection } from "./RestaurantPicker";

async function loadMenu(restaurantId: string) {
  try {
    return await getRestaurantMenu(restaurantId);
  } catch (error) {
    if (isApiError(error) && error.code === "restaurant_not_found") return null;
    throw error;
  }
}

/** Read-only view of what the storefront currently serves for one restaurant. */
export async function CmsCatalog(selection: RestaurantSelection) {
  await requireStaff();
  const { restaurants, selectedId, selected } = await loadRestaurantPicker(selection);
  const menu = selectedId ? await loadMenu(selectedId) : null;
  const rows = (menu?.sections ?? []).flatMap((section) =>
    section.items.map((item) => [
      item.name,
      section.category.name,
      item.price === 0 && !item.available ? "—" : `$${item.price.toFixed(2)}`,
      item.available ? "Available" : "Unavailable",
    ]),
  );

  return (
    <div className="space-y-6">
      <RestaurantPicker path="/cms/products" query={selection.query} restaurants={restaurants} selectedId={selectedId} />
      {selectedId ? (
        <CmsTable
          title={selected?.name ?? "Products"}
          description={rows.length > 0 ? "Lowest price of each product, as shown on the storefront." : "This restaurant has no menu."}
          headers={["Product", "Category", "From", "Status"]}
          rows={rows}
        />
      ) : null}
    </div>
  );
}
