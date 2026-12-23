import { Suspense, type ReactNode } from "react";
import { LoadingState } from "@/src/components/ui/LoadingState";
import { CmsNav, type CmsNavLink } from "@/src/features/cms/components/CmsNav";
import { SignOutButton } from "@/src/features/cms/components/SignOutButton";
import { requireStaff } from "@/src/features/cms/services/staffSession.server";
import { getDataSource } from "@/src/lib/api/dataSource";

const demoLinks: CmsNavLink[] = [
  { href: "/cms", label: "Overview" },
  { href: "/cms/products", label: "Products" },
  { href: "/cms/combinations", label: "Combinations" },
  { href: "/cms/pricing", label: "Pricing" },
  { href: "/cms/images", label: "Images" },
  { href: "/cms/promotions", label: "Promotions" },
];

const links: (CmsNavLink & { adminOnly?: boolean })[] = [
  { href: "/cms", label: "Overview" },
  { href: "/cms/orders", label: "Orders" },
  { href: "/cms/restaurants", label: "Restaurants" },
  { href: "/cms/products", label: "Products" },
  { href: "/cms/pricing", label: "Pricing", adminOnly: true },
  { href: "/cms/import", label: "Import", adminOnly: true },
  { href: "/cms/staff", label: "Staff", adminOnly: true },
  { href: "/cms/activity", label: "Activity", adminOnly: true },
  { href: "/cms/account", label: "Account" },
];

function CmsShell({
  description,
  navigation,
  actions,
  children,
}: {
  description: string;
  navigation: CmsNavLink[];
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-surface">
      <div className="mx-auto max-w-7xl px-5 py-8">
        <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.12em] text-brand">Crunchicks</p>
            <h1 className="mt-2 text-3xl font-bold text-primary">Restaurant management</h1>
            <p className="mt-2 max-w-2xl text-sm text-secondary">{description}</p>
          </div>
          {actions}
        </div>
        <CmsNav links={navigation} />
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
      navigation={links.filter((link) => !link.adminOnly || staff.role === "admin")}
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
