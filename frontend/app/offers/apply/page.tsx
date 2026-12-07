import Link from "next/link";
import { PromoCode } from "@/src/features/offers/components/PromoCode";

export default function ApplyOfferPage() {
  return (
    <div className="mx-auto max-w-2xl px-5 py-10">
      <h1 className="text-3xl font-bold text-primary">Apply an Offer</h1>
      <div className="mt-5">
        <PromoCode />
      </div>
      <Link href="/offers" className="mt-5 inline-block font-bold text-brand">
        Return to offers
      </Link>
    </div>
  );
}
