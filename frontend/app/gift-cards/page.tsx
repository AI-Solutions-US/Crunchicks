import { InformationalPage } from "@/src/components/shared/InformationalPage";

export default function GiftCardsPage() {
  return (
    <InformationalPage
      eyebrow="Gift cards"
      title="Give the gift of chicken"
      introduction="Gift cards are a convenient way to share a favorite meal with friends and family."
      sections={[
        { title: "Choose a gift", body: "Select a gift card amount through a future supported gift-card service. This page does not process purchases." },
        { title: "Redeem a card", body: "Gift-card redemption and balance lookup require a backend contract and are intentionally not simulated here." },
        { title: "Need assistance?", body: "For gift-card support, connect this page to the organization’s approved customer-support workflow." },
      ]}
    />
  );
}
