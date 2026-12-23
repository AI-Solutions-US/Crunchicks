import { InformationalPage } from "@/src/components/shared/InformationalPage";

export default function PrivacyPolicyPage() {
  return (
    <InformationalPage
      eyebrow="Legal"
      title="Privacy policy"
      introduction="Draft. This page describes what the site stores today. The final policy is not published yet."
      sections={[
        { title: "What we store", body: "When you create an account we store your name, email address, optional phone number, and a protected form of your password. When you place an order we store your name, phone number, and what you ordered. We do not store payment details." },
        { title: "Cookies", body: "Logging in sets cookies that keep you logged in for up to 30 days. Another cookie remembers the restaurant you chose. We do not use advertising cookies." },
        { title: "Contact", body: "For a question about your data, ask at your Crunchicks restaurant." },
      ]}
    />
  );
}
