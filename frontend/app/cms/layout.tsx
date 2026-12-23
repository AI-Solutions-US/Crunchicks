import type { Metadata } from "next";
import { Figtree } from "next/font/google";
import type { ReactNode } from "react";

const figtree = Figtree({ subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  title: "Crunchicks CMS",
  robots: { index: false, follow: false },
};

/** `.cms` in globals.css gives staff pages their own colors and corners. */
export default function CmsLayout({ children }: { children: ReactNode }) {
  return <div className={`cms min-h-screen ${figtree.className}`}>{children}</div>;
}
