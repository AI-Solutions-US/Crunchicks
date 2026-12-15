import { FeatureUnavailable } from "@/src/components/shared/FeatureUnavailable";
import { getDataSource } from "@/src/lib/api/dataSource";
import { getOffers } from "../services/offerService";
import { OffersPresenter } from "../presenters/OffersPresenter";

export async function OffersContainer() {
  if (getDataSource() === "api") {
    return (
      <FeatureUnavailable
        title="Offers are coming soon"
        description="There are no online offers yet. Please check back later."
      />
    );
  }

  const offers = await getOffers();
  return <OffersPresenter offers={offers} />;
}
