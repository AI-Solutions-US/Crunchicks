import { mockOffers } from "../data/mockOffers";

export async function getOffers() {
  return mockOffers;
}

export async function getOfferById(offerId: string) {
  return mockOffers.find((offer) => offer.id === offerId) ?? null;
}
