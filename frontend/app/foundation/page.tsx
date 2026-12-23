import { InformationalPage } from "@/src/components/shared/InformationalPage";

export default function FoundationPage() {
  return (
    <InformationalPage
      eyebrow="Community"
      title="Community"
      introduction="Crunchicks has not published a community program yet."
      sections={[
        { title: "Have an idea?", body: "Talk to the team at your Crunchicks restaurant." },
      ]}
    />
  );
}
