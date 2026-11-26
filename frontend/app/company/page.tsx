import { InformationalPage } from "@/src/components/shared/InformationalPage";

export default function CompanyPage() {
  return (
    <InformationalPage
      eyebrow="About us"
      title="Our company"
      introduction="Crunchicks is known for bold flavors, crispy chicken, and a menu made for sharing."
      sections={[
        { title: "Our story", body: "This page provides a lightweight company-information composition for the reconstructed storefront." },
        { title: "Our approach", body: "We focus on a simple restaurant experience: discover a location, explore the menu, and choose how to enjoy your meal." },
        { title: "Our restaurants", body: "Use the restaurant locator to explore locations and availability in the frontend experience." },
        { title: "Careers and partnerships", body: "External company workflows are not connected in this frontend-only implementation." },
      ]}
    />
  );
}

