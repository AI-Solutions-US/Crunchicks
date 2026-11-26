import { InformationalPage } from "@/src/components/shared/InformationalPage";

export default function SupportPage() {
  return (
    <InformationalPage
      eyebrow="Support"
      title="How can we help?"
      introduction="Explore help topics for restaurants, menu browsing, rewards, and your shopping bag."
      sections={[
        { title: "Ordering help", body: "Review your bag, choose pickup or delivery, and confirm the mock order summary before continuing." },
        { title: "Restaurant help", body: "Use the store locator to search by place and view mock restaurant availability." },
        { title: "Rewards help", body: "Rewards account actions are simulated locally for interface verification and do not collect credentials." },
        { title: "Need more help?", body: "This reconstruction does not connect to a support system. Backend support workflows can be added when an API contract is available." },
      ]}
    />
  );
}
