import { InformationalPage } from "@/src/components/shared/InformationalPage";

export default function TermsOfServicePage() {
  return (
    <InformationalPage
      eyebrow="Legal"
      title="Terms of service"
      introduction="Draft. The final terms are not published yet."
      sections={[
        { title: "Prices and availability", body: "The menu, prices, and availability can differ between restaurants and can change." },
        { title: "Orders", body: "Orders are for pickup at the restaurant you choose." },
      ]}
    />
  );
}
