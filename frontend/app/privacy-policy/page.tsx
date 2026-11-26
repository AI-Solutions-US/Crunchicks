import { InformationalPage } from "@/src/components/shared/InformationalPage";

export default function PrivacyPolicyPage() {
  return (
    <InformationalPage
      eyebrow="Legal"
      title="Privacy policy"
      introduction="This placeholder page reserves the customer-facing privacy-policy route without collecting personal information."
      sections={[
        { title: "Information use", body: "The frontend reconstruction does not submit account, payment, or order data to an external service." },
        { title: "Cookies and preferences", body: "Production cookie and privacy behavior should be described using approved legal content and consent requirements." },
        { title: "Contact", body: "Approved privacy contact details should replace this preview content before production use." },
      ]}
    />
  );
}
