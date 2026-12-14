import { LoadingState } from "@/src/components/ui/LoadingState";

export default function Loading() {
  return (
    <LoadingState
      label="Loading Crunchicks"
      description="Fetching the latest storefront content."
    />
  );
}
