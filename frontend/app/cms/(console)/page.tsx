import Link from "next/link";
import { Card } from "@/src/components/ui/Card";
import { getDataSource } from "@/src/lib/api/dataSource";

export default function CmsPage() {
  const areas = getDataSource() === "api" ? [
    ["Orders", "See open orders and move them along.", "/cms/orders"],
    ["Restaurants", "Set sales tax, preparation time, and pickup hours.", "/cms/restaurants"],
    ["Products", "See the menu and prices each restaurant shows.", "/cms/products"],
    ["Import", "Replace restaurants, menu, and prices from CSV files.", "/cms/import"],
    ["Account", "Change your password.", "/cms/account"],
  ] : [
    ["Products", "Manage menu item names, categories, and publishing state.", "/cms/products"],
    ["Combinations", "Configure bundle and combination relationships.", "/cms/combinations"],
    ["Pricing", "Review mock base prices and location overrides.", "/cms/pricing"],
    ["Images", "Review product and promotional media assets.", "/cms/images"],
    ["Promotions", "Manage placements and availability windows.", "/cms/promotions"],
  ];
  return <div className="grid gap-5 md:grid-cols-2">{areas.map(([title, description, href]) => <Link key={href} href={href}><Card className="h-full p-6 hover:border-brand"><h2 className="text-xl font-bold text-primary">{title}</h2><p className="mt-2 text-sm leading-6 text-secondary">{description}</p><span className="mt-5 inline-block text-sm font-bold text-brand">Open section →</span></Card></Link>)}</div>;
}
