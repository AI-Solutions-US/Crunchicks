import { getOffers } from "../services/offerService";
import { OffersPresenter } from "../presenters/OffersPresenter";

export async function OffersContainer() {
  const offers = await getOffers();
  return <OffersPresenter offers={offers} />;
}
