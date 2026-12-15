import { BagContainer } from "@/src/features/bag";
import { BagCheckout } from "@/src/features/orders/components/BagCheckout";
import { getDataSource } from "@/src/lib/api/dataSource";

export default function BagPage() {
  return getDataSource() === "api" ? <BagCheckout /> : <BagContainer />;
}
