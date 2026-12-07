import { InformationalPage } from "@/src/components/shared/InformationalPage";

export default function FaqPage() {
  return (
    <InformationalPage
      eyebrow="Help center"
      title="Frequently asked questions"
      introduction="Find quick answers about ordering, restaurants, menu information, and this frontend preview."
      sections={[
        { title: "How do I place an order?", body: "Browse the menu, open an item to review it, and add items to your bag. Checkout is represented as a frontend-only preview." },
        { title: "How do I find a restaurant?", body: "Use the Restaurants link to search the mock locations and choose pickup or delivery as your preferred mode." },
        { title: "Can I change my order?", body: "The bag supports local quantity changes before checkout. No order is submitted or persisted." },
        { title: "Where can I find nutrition information?", body: "Visit Nutrition & Allergen for the available informational content. Product nutrition values remain outside this mock data set." },
      ]}
    />
  );
}
