import { InformationalPage } from "@/src/components/shared/InformationalPage";

export default function NutritionalInformationPage() {
  return (
    <InformationalPage
      eyebrow="Menu information"
      title="Nutrition and allergens"
      introduction="Nutrition and allergen details are not on the site yet."
      sections={[
        { title: "If you have an allergy", body: "Ask at the restaurant before you order. Do not assume an item is free of an allergen because it is not mentioned." },
        { title: "What the menu shows", body: "Item descriptions name the main ingredients only. They are not a full ingredient or allergen statement." },
      ]}
    />
  );
}
