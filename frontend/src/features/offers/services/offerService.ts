import { serverMockService as mockService } from "@/src/lib/api/serverMockService";
import { mockOffers } from "../data/mockOffers";

export async function getOffers() {
  return mockService("offers.getOffers", () => mockOffers);
}

export async function getOfferById(offerId: string) {
  return mockService(
    "offers.getOfferById",
    () => mockOffers.find((offer) => offer.id === offerId) ?? null,
  );
}
