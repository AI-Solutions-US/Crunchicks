import { InformationalPage } from "@/src/components/shared/InformationalPage";

export default function PrivacyPolicyPage() {
  return (
    <InformationalPage
      eyebrow="Legal"
      title="Privacy policy"
      introduction="This placeholder describes what the site stores today. It is not an approved privacy policy."
      sections={[
        { title: "Information use", body: "When you create an account we store your name, email address, optional phone number, and a protected form of your password. When you place an order we store your name, phone number, and what you ordered. We do not store payment details." },
        { title: "Cookies and preferences", body: "Logging in sets cookies that keep you logged in for up to 30 days. Approved legal content and consent requirements are still needed before launch." },
        { title: "Contact", body: "Approved privacy contact details should replace this preview content before production use." },
      ]}
    />
  );
}
