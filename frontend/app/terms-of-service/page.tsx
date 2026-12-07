import { InformationalPage } from "@/src/components/shared/InformationalPage";

export default function TermsOfServicePage() {
  return (
    <InformationalPage
      eyebrow="Legal"
      title="Terms of service"
      introduction="These placeholder sections establish the legal-page composition for the frontend reconstruction."
      sections={[
        { title: "Using this site", body: "Use of the production service is governed by the organization’s approved terms. This reconstruction has no production account or ordering effect." },
        { title: "Orders and availability", body: "Menu, pricing, restaurant availability, and fulfillment details can vary by location and time." },
        { title: "Updates", body: "Approved legal copy should replace this preview content before production use." },
      ]}
    />
  );
}
