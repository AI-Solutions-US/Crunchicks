import { CmsTable } from "@/src/features/cms/components/CmsTable";

const combinations = [
  ["Build Your Own Bundle", "2 items + side", "Published"],
  ["Family Meal", "Chicken + 2 sides + biscuits", "Published"],
  ["Lunch Combo", "Sandwich + side + drink", "Draft"],
];

export default function CmsCombinationsPage() {
  return <CmsTable title="Combinations" description="Configure the item relationships used by bundles and meal combinations." actionLabel="Add combination" headers={["Combination", "Contents", "Status"]} rows={combinations} />;
}
