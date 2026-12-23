import { InformationalPage } from "@/src/components/shared/InformationalPage";

export default function FaqPage() {
  return (
    <InformationalPage
      eyebrow="Help center"
      title="Frequently asked questions"
      introduction="Answers about ordering, restaurants, and the menu."
      sections={[
        { title: "How do I order?", body: "Choose a restaurant, open an item, pick your options, and add it to your bag. The bag shows the total and tells you if that restaurant is taking online orders. If it is not, order at the restaurant." },
        { title: "How do I find a restaurant?", body: "Open Restaurants and search by name, street, city, or ZIP code." },
        { title: "Do you deliver?", body: "Not through this site yet. Orders here are for pickup." },
        { title: "Can I change my order?", body: "You can change your bag at any time before you place the order. After that, contact the restaurant." },
        { title: "Where is allergen information?", body: "It is not on the site yet. Ask at the restaurant before you order if you have an allergy." },
      ]}
    />
  );
}
