import { InformationalPage } from "@/src/components/shared/InformationalPage";

export default function NutritionalInformationPage() {
  return (
    <InformationalPage
      eyebrow="Menu information"
      title="Nutrition & allergen information"
      introduction="Use this page as the entry point for approved nutrition, ingredient, and allergen guidance."
      sections={[
        { title: "Nutrition facts", body: "Detailed nutrition values should be supplied from a verified product data source before publication." },
        { title: "Allergen guidance", body: "Allergen information can vary by preparation and restaurant. Consult approved source data before making dietary decisions." },
        { title: "Menu changes", body: "Limited-time products and recipe updates should be reflected through the future menu content service." },
      ]}
    />
  );
}
