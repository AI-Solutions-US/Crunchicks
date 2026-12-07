# Tracking and recommendations frontend

The order route `/orders/[orderId]` renders a typed mock order timeline and
fulfillment summary. Recommendation cards use a separate typed service and
display a mock ranking reason such as pairing or popularity.

No order status is received from a fulfillment provider and recommendation
ranking does not use customer profiling. Both services are async-compatible
boundaries for future backend integration.
