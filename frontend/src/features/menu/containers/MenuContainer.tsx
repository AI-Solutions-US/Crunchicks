import { getMenuCategories, getMenuPromotions } from "../services/menuService";
import { loadForSelectedRestaurant } from "../services/storeContext";
import { ChooseRestaurantState } from "../components/MenuStoreStates";
import { MenuLandingPresenter } from "../presenters/MenuLandingPresenter";

export async function MenuContainer() {
  const result = await loadForSelectedRestaurant((restaurantId) =>
    Promise.all([getMenuCategories(restaurantId), getMenuPromotions()]),
  );

  if (result.status === "restaurant-required") {
    return <ChooseRestaurantState reason={result.reason} />;
  }

  const [categories, promotions] = result.data;

  return <MenuLandingPresenter categories={categories} promotions={promotions} />;
}
