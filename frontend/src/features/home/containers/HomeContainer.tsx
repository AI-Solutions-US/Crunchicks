import { getHomeContent } from "../services/homeService";
import { HomePresenter } from "../presenters/HomePresenter";

export async function HomeContainer() {
  const content = await getHomeContent();

  return (
    <HomePresenter
      slides={content.slides}
      crowdFavorites={content.crowdFavorites}
      promotions={content.promotions}
    />
  );
}
