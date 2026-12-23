import Link from "next/link";
import { Suspense } from "react";
import { Card } from "@/src/components/ui/Card";
import { LoadingState } from "@/src/components/ui/LoadingState";
import { requireStaff } from "@/src/features/cms/services/staffSession.server";
import { getDataSource } from "@/src/lib/api/dataSource";

type Area = { title: string; description: string; href: string; adminOnly?: boolean };

const areas: Area[] = [
  { title: "Orders", description: "See open orders and move them along.", href: "/cms/orders" },
  { title: "Restaurants", description: "Address, opening hours, sales tax, and preparation time.", href: "/cms/restaurants" },
  { title: "Products", description: "Menu items, their sizes, and the choices customers get.", href: "/cms/products" },
  { title: "Pricing", description: "Change prices and mark items sold out, per restaurant.", href: "/cms/pricing", adminOnly: true },
  { title: "Import", description: "Replace the menu from files, or go back to an earlier one.", href: "/cms/import", adminOnly: true },
  { title: "Staff", description: "Add people, set their role, and reset passwords.", href: "/cms/staff", adminOnly: true },
  { title: "Activity", description: "See who changed what, and when.", href: "/cms/activity", adminOnly: true },
  { title: "Account", description: "Change your password.", href: "/cms/account" },
];

const demoAreas: Area[] = [
  { title: "Products", description: "Manage menu item names, categories, and publishing state.", href: "/cms/products" },
  { title: "Combinations", description: "Configure bundle and combination relationships.", href: "/cms/combinations" },
  { title: "Pricing", description: "Review mock base prices and location overrides.", href: "/cms/pricing" },
  { title: "Images", description: "Review product and promotional media assets.", href: "/cms/images" },
  { title: "Promotions", description: "Manage placements and availability windows.", href: "/cms/promotions" },
];

function AreaCards({ items }: { items: Area[] }) {
  return (
    <div className="grid gap-5 md:grid-cols-2">
      {items.map(({ title, description, href }) => (
        <Link key={href} href={href}>
          <Card className="h-full p-6 hover:border-brand">
            <h2 className="text-xl font-bold text-primary">{title}</h2>
            <p className="mt-2 text-sm leading-6 text-secondary">{description}</p>
          </Card>
        </Link>
      ))}
    </div>
  );
}

async function StaffAreas() {
  const staff = await requireStaff();
  return <AreaCards items={areas.filter((area) => !area.adminOnly || staff.role === "admin")} />;
}

export default function CmsPage() {
  if (getDataSource() === "mock") return <AreaCards items={demoAreas} />;

  return (
    <Suspense fallback={<LoadingState label="Loading" />}>
      <StaffAreas />
    </Suspense>
  );
}
