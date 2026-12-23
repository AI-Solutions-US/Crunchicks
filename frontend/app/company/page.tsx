import { InformationalPage } from "@/src/components/shared/InformationalPage";

export default function CompanyPage() {
  return (
    <InformationalPage
      eyebrow="About us"
      title="About Crunchicks"
      introduction="Crunchicks serves crispy chicken, shawarma, and rice platters in Rochester, New York."
      sections={[
        { title: "The food", body: "Tenders, wings, nuggets, sandwiches, seafood, loaded fries, shawarma, and rice platters, with 14 signature sauces." },
        { title: "Our restaurants", body: "Open Restaurants to see addresses and opening hours." },
      ]}
    />
  );
}
