import { getMenuCategories, getMenuPromotions } from "../services/menuService";
import { MenuLandingPresenter } from "../presenters/MenuLandingPresenter";

export async function MenuContainer() {
  const [categories, promotions] = await Promise.all([
    getMenuCategories(),
    getMenuPromotions(),
  ]);

  return <MenuLandingPresenter categories={categories} promotions={promotions} />;
}
