import { InformationalPage } from "@/src/components/shared/InformationalPage";

export default function OurStoryPage() {
  return (
    <InformationalPage
      eyebrow="Our story"
      title="Made for flavor"
      introduction="A short brand-story page keeps the customer-facing experience complete while backend content management remains out of scope."
      sections={[
        { title: "Bold beginnings", body: "The Crunchicks experience is centered on distinctive flavor, hospitality, and food worth coming back for." },
        { title: "Made to share", body: "From individual favorites to family-style meals, the menu supports different ways to gather around great food." },
        { title: "What comes next", body: "Published company content can be supplied through a future content service without changing this page shell." },
      ]}
    />
  );
}

