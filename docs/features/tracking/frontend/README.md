# Tracking and recommendations frontend

The order route `/orders/[orderId]` currently renders a typed mock order
timeline and fulfillment summary. Recommendation cards use a separate typed
service and display a mock ranking reason such as pairing or popularity.

No order status is received from a fulfillment provider and recommendation
ranking does not use customer profiling. Target tracking and order ownership
are described in [`../backend/README.md`](../backend/README.md); recommendation
ranking remains a separate backend contract to define if personalization is
approved.
