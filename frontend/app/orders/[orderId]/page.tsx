import { FeatureUnavailable } from "@/src/components/shared/FeatureUnavailable";
import { Card } from "@/src/components/ui/Card";
import { LoadingState } from "@/src/components/ui/LoadingState";
import { getDataSource } from "@/src/lib/api/dataSource";
import { Suspense } from "react";
import { RecommendationGrid } from "@/src/features/recommendations/components/RecommendationGrid";
import { getRecommendations } from "@/src/features/recommendations/services/recommendationService";
import { OrderTimeline } from "@/src/features/tracking/components/OrderTimeline";
import { getOrderTracking } from "@/src/features/tracking/services/trackingService";

async function OrderContent({ params }: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await params;
  const [order, recommendations] = await Promise.all([getOrderTracking(orderId), getRecommendations()]);

  return (
    <div className="mx-auto max-w-6xl px-5 py-8">
      <p className="text-sm font-bold uppercase tracking-[0.12em] text-brand">Order tracking</p>
      <h1 className="mt-2 text-3xl font-bold text-primary">Order {order.orderId}</h1>
      <div className="mt-8 grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <Card className="h-fit p-6">
          <p className="text-sm text-secondary">{order.fulfillment} at</p>
          <h2 className="mt-1 text-xl font-bold text-primary">{order.restaurant}</h2>
          <p className="mt-5 text-sm font-bold text-brand">Estimated time: {order.estimatedTime}</p>
          <p className="mt-3 text-sm leading-6 text-secondary">This is a mock status timeline for interface verification. It does not represent a live fulfillment order.</p>
        </Card>
        <Card className="p-6"><OrderTimeline steps={order.steps} /></Card>
      </div>
      <div className="mt-10"><RecommendationGrid recommendations={recommendations} /></div>
    </div>
  );
}

export default function OrderPage({ params }: { params: Promise<{ orderId: string }> }) {
  if (getDataSource() === "api") {
    return (
      <FeatureUnavailable
        title="Order tracking is coming soon"
        description="Online ordering is not available yet, so there are no orders to track."
      />
    );
  }

  return (
    <Suspense fallback={<LoadingState label="Loading order tracking" size="inline" />}>
      <OrderContent params={params} />
    </Suspense>
  );
}
