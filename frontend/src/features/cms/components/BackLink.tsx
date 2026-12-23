import Link from "next/link";
import { Icon } from "@/src/components/shared/Icon";

export function BackLink({ href, children }: { href: string; children: string }) {
  return (
    <Link href={href} className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-secondary hover:text-primary">
      <Icon name="chevron-left" className="h-4 w-4" />
      {children}
    </Link>
  );
}
