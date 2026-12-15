import { CmsDemoOnly } from "@/src/features/cms/components/CmsDemoOnly";
import { CmsTable } from "@/src/features/cms/components/CmsTable";

const prices = [
  ["Classic Chicken Sandwich", "Base price", "$5.99", "Default"],
  ["3Pc Signature Chicken", "Base price", "$8.99", "Default"],
  ["8Pc Family Meal", "Base price", "$28.99", "Default"],
];

export default function CmsPricingPage() {
  return <CmsDemoOnly title="Pricing"><CmsTable title="Pricing" description="Review mock menu pricing before a future pricing service is connected." actionLabel="Add price rule" headers={["Product", "Rule", "Amount", "Scope"]} rows={prices} /></CmsDemoOnly>;
}
