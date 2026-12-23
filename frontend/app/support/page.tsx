import { InformationalPage } from "@/src/components/shared/InformationalPage";

export default function SupportPage() {
  return (
    <InformationalPage
      eyebrow="Support"
      title="How can we help?"
      introduction="Help with ordering, restaurants, and your account."
      sections={[
        { title: "Ordering", body: "Your bag shows the restaurant, the total, and the pickup time. If online ordering is not open, the bag says so." },
        { title: "Restaurants", body: "Open Restaurants to see addresses and opening hours." },
        { title: "Your account", body: "Log in to change your details and see past orders." },
        { title: "A problem with an order", body: "Contact the restaurant that prepared it and give them your order number." },
      ]}
    />
  );
}
