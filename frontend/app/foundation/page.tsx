import { InformationalPage } from "@/src/components/shared/InformationalPage";

export default function FoundationPage() {
  return (
    <InformationalPage
      eyebrow="Community"
      title="Crunchicks foundation"
      introduction="The foundation page provides a customer-facing place for community and charitable information."
      sections={[
        { title: "Community focus", body: "Share approved foundation initiatives and community stories here when source content is available." },
        { title: "Ways to support", body: "Donation and partnership actions are not connected in this frontend reconstruction." },
        { title: "Program updates", body: "Future published updates can be supplied by a content management service." },
      ]}
    />
  );
}

