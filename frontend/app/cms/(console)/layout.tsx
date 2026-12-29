import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { LoadingState } from "@/src/components/ui/LoadingState";
import { CmsNav, type CmsNavGroup, type CmsNavLink } from "@/src/features/cms/components/CmsNav";
import { CmsPageHeader } from "@/src/features/cms/components/CmsPageHeader";
import { SignOutButton } from "@/src/features/cms/components/SignOutButton";
import { requireStaff } from "@/src/features/cms/services/staffSession.server";
import { getDataSource } from "@/src/lib/api/dataSource";

const demoGroups: CmsNavGroup[] = [
  {
    links: [
      { href: "/cms", label: "Overview" },
      { href: "/cms/products", label: "Products" },
      { href: "/cms/combinations", label: "Combinations" },
      { href: "/cms/pricing", label: "Pricing" },
      { href: "/cms/images", label: "Images" },
      { href: "/cms/promotions", label: "Promotions" },
    ],
  },
];

const groups: { title?: string; links: (CmsNavLink & { adminOnly?: boolean })[] }[] = [
  {
    links: [
      { href: "/cms", label: "Overview" },
      { href: "/cms/orders", label: "Orders" },
    ],
  },
  {
    title: "Menu",
    links: [
      { href: "/cms/products", label: "Products" },
      { href: "/cms/choices", label: "Shared choices", adminOnly: true },
      { href: "/cms/images", label: "Photos", adminOnly: true },
      { href: "/cms/ingredients", label: "Food Studio", adminOnly: true },
      { href: "/cms/pricing", label: "Pricing", adminOnly: true },
      { href: "/cms/import", label: "Import", adminOnly: true },
    ],
  },
  {
    title: "Business",
    links: [
      { href: "/cms/restaurants", label: "Restaurants" },
      { href: "/cms/rewards", label: "Rewards", adminOnly: true },
      { href: "/cms/staff", label: "Staff", adminOnly: true },
      { href: "/cms/activity", label: "Activity", adminOnly: true },
    ],
  },
];

function CmsShell({ navigation, person, children }: { navigation: CmsNavGroup[]; person?: ReactNode; children: ReactNode }) {
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[240px_minmax(0,1fr)]">
      <div className="flex flex-wrap items-center border-b border-border bg-surface lg:sticky lg:top-0 lg:h-screen lg:flex-col lg:flex-nowrap lg:items-stretch lg:border-b-0 lg:border-r">
        <Link href="/cms" className="order-1 flex min-h-14 items-center px-6 text-lg font-bold text-primary lg:min-h-16">
          Crunchicks
        </Link>
        <CmsNav groups={navigation} />
        {person ? <div className="order-2 ml-auto lg:order-3 lg:ml-0 lg:border-t lg:border-border lg:p-3">{person}</div> : null}
      </div>
      <div className="mx-auto w-full min-w-0 max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <CmsPageHeader demo={!person} />
        {children}
      </div>
    </div>
  );
}

async function StaffShell({ children }: { children: ReactNode }) {
  const staff = await requireStaff();
  const navigation = groups
    .map((group) => ({ ...group, links: group.links.filter((link) => !link.adminOnly || staff.role === "admin") }));

  return (
    <CmsShell
      navigation={navigation}
      person={
        <>
          <p className="hidden truncate px-3 pt-1 text-sm font-bold text-primary lg:block">{staff.displayName}</p>
          <p className="hidden px-3 text-sm text-secondary lg:block">{staff.role === "admin" ? "Administrator" : "Editor"}</p>
          <div className="flex px-1 lg:mt-1 lg:px-0">
            <Link href="/cms/account" className="flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-secondary hover:bg-border/60 hover:text-primary">
              Account
            </Link>
            <SignOutButton />
          </div>
        </>
      }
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
  if (getDataSource() === "mock") return <CmsShell navigation={demoGroups}>{children}</CmsShell>;

  return (
    <Suspense fallback={<LoadingState label="Loading the CMS" />}>
      <StaffShell>{children}</StaffShell>
    </Suspense>
  );
}
