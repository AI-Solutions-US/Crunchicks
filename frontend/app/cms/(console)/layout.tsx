import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { LoadingState } from "@/src/components/ui/LoadingState";
import { SignOutButton } from "@/src/features/cms/components/SignOutButton";
import { requireStaff } from "@/src/features/cms/services/staffSession.server";
import { getDataSource } from "@/src/lib/api/dataSource";

type NavLink = { href: string; label: string };

const demoLinks: NavLink[] = [
  { href: "/cms", label: "Overview" },
  { href: "/cms/products", label: "Products" },
  { href: "/cms/combinations", label: "Combinations" },
  { href: "/cms/pricing", label: "Pricing" },
  { href: "/cms/images", label: "Images" },
  { href: "/cms/promotions", label: "Promotions" },
];

const links: NavLink[] = [
  { href: "/cms", label: "Overview" },
  { href: "/cms/orders", label: "Orders" },
  { href: "/cms/restaurants", label: "Restaurants" },
  { href: "/cms/products", label: "Products" },
  { href: "/cms/pricing", label: "Pricing" },
  { href: "/cms/import", label: "Import" },
  { href: "/cms/account", label: "Account" },
];

function CmsShell({
  description,
  navigation,
  actions,
  children,
}: {
  description: string;
  navigation: NavLink[];
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="min-h-[calc(100vh-4.5rem)] bg-surface">
      <div className="mx-auto max-w-7xl px-5 py-8">
        <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.12em] text-brand">Operations</p>
            <h1 className="mt-2 text-3xl font-bold text-primary">Content management</h1>
            <p className="mt-2 max-w-2xl text-sm text-secondary">{description}</p>
          </div>
          {actions}
        </div>
        <nav className="mb-6 flex gap-2 overflow-x-auto pb-2" aria-label="CMS navigation">
          {navigation.map((link) => <Link key={link.href} href={link.href} className="whitespace-nowrap rounded-full border border-border bg-white px-4 py-2 text-sm font-bold text-primary hover:border-brand hover:text-brand">{link.label}</Link>)}
        </nav>
        {children}
      </div>
    </div>
  );
}

async function StaffShell({ children }: { children: ReactNode }) {
  const staff = await requireStaff();

  return (
    <CmsShell
      description={`Signed in as ${staff.displayName} (${staff.role})`}
      navigation={links}
      actions={<SignOutButton />}
    >
      {children}
    </CmsShell>
  );
}

/**
 * In API mode the whole console requires a staff session. This is a
 * convenience for visitors, not the security boundary: pages render alongside
 * layouts, so every page loads its data with `staffRequest`, and the API
 * authorizes each call.
 */
export default function CmsConsoleLayout({ children }: { children: ReactNode }) {
  if (getDataSource() === "mock") {
    return (
      <CmsShell
        description="Manage mock menu content and merchandising views. Changes are not persisted."
        navigation={demoLinks}
      >
        {children}
      </CmsShell>
    );
  }

  return (
    <Suspense fallback={<LoadingState label="Loading the CMS" />}>
      <StaffShell>{children}</StaffShell>
    </Suspense>
  );
}
