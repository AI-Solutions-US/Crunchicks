import { InformationalPage } from "@/src/components/shared/InformationalPage";

export default function GiftCardsPage() {
  return (
    <InformationalPage
      eyebrow="Gift cards"
      title="Gift cards are coming soon"
      introduction="You cannot buy or redeem a gift card online yet."
      sections={[
        { title: "Buying a gift card", body: "Ask at the restaurant whether gift cards are available there." },
        { title: "Redeeming a gift card", body: "Gift cards cannot be used on this site yet." },
      ]}
    />
  );
}
