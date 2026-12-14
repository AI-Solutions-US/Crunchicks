import { Suspense } from "react";
import { LoadingState } from "@/src/components/ui/LoadingState";
import { MenuContainer } from "@/src/features/menu";

export default function MenuPage() {
  return (
    <Suspense fallback={<LoadingState label="Loading menu" size="inline" />}>
      <MenuContainer />
    </Suspense>
  );
}
