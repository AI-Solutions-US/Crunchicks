# Tracking and recommendations frontend

With API data, `/orders/[orderId]` shows the real order and its status and refreshes
every 20 seconds (`src/features/orders/components/OrderTracking.tsx`); see
[orders](../../checkout/backend/orders.md). It shows no recommendations.

With mock data it renders a typed mock order timeline and fulfillment summary.
Recommendation cards use a separate typed
service and display a mock ranking reason such as pairing or popularity.

No order status is received from a courier, and recommendation
ranking does not use customer profiling. Target tracking and order ownership
are described in [`../backend/README.md`](../backend/README.md); recommendation
ranking remains a separate backend contract to define if personalization is
approved.
