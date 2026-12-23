import { InformationalPage } from "@/src/components/shared/InformationalPage";

export default function OurStoryPage() {
  return (
    <InformationalPage
      eyebrow="Our story"
      title="Crispy chicken and shawarma, one kitchen"
      introduction="Crunchicks is a Rochester restaurant."
      sections={[
        { title: "Pick your crunch", body: "Tenders, whole wings, party wings, and nuggets come with the sauce you choose." },
        { title: "Pick your platter", body: "Shawarma and rice platters come with the protein you choose." },
        { title: "Bring everyone", body: "Family meals come with 8, 12, or 16 pieces." },
      ]}
    />
  );
}
