import { CmsTable } from "@/src/features/cms/components/CmsTable";
import { getCmsProducts } from "@/src/features/cms/services/cmsService";

export default async function CmsProductsPage() {
  const products = await getCmsProducts();
  return <CmsTable title="Products" description="Review menu products and their publishing state." actionLabel="Add product" headers={["Product", "Category", "Price", "Status"]} rows={products.map((product) => [product.name, product.category, `$${product.price.toFixed(2)}`, product.status])} />;
}
