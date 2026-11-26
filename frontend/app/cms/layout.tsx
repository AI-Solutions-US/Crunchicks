import Link from "next/link";

const links = [
  { href: "/cms", label: "Overview" },
  { href: "/cms/products", label: "Products" },
  { href: "/cms/combinations", label: "Combinations" },
  { href: "/cms/pricing", label: "Pricing" },
  { href: "/cms/images", label: "Images" },
  { href: "/cms/promotions", label: "Promotions" },
];

export default function CmsLayout({ children }: LayoutProps<"/cms">) {
  return (
    <div className="min-h-[calc(100vh-4.5rem)] bg-surface">
      <div className="mx-auto max-w-7xl px-5 py-8">
        <div className="mb-8">
          <p className="text-sm font-bold uppercase tracking-[0.12em] text-brand">Operations</p>
          <h1 className="mt-2 text-3xl font-bold text-primary">Content management</h1>
          <p className="mt-2 max-w-2xl text-sm text-secondary">Manage mock menu content and merchandising views. Changes are not persisted.</p>
        </div>
        <nav className="mb-6 flex gap-2 overflow-x-auto pb-2" aria-label="CMS navigation">
          {links.map((link) => <Link key={link.href} href={link.href} className="whitespace-nowrap rounded-full border border-border bg-white px-4 py-2 text-sm font-bold text-primary hover:border-brand hover:text-brand">{link.label}</Link>)}
        </nav>
        {children}
      </div>
    </div>
  );
}
