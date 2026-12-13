# Order Tracking Backend

## Status

The current order timeline is mock data. Production tracking requires an order
created by the checkout flow and a trusted status source; neither integration
exists yet.

## Responsibilities

- Return authorized order summary and status history by a stable order
  reference.
- Receive/reconcile fulfillment status from the approved provider or internal
  operations workflow.
- Normalize provider events into documented customer-facing order states.
- Ensure a customer or authorized CMS role can only read permitted orders.

## Operations to contract

- Read one order's current status and customer-safe timeline.
- Read a paginated status history when required.
- Accept provider callbacks/webhooks only through verified backend routes.
- Support authorized operations corrections with an audit trail if approved.

## Rules and dependencies

- Do not infer order existence or success from a frontend cart or payment
  redirect.
- Verify order ownership/session or a separate secure tracking token before
  returning customer data.
- Verify webhook signatures, reject replays, and handle out-of-order events
  using a documented transition model.
- Keep provider-specific event names out of the frontend contract.

## Unresolved decisions

- Fulfillment/status provider, polling/webhook strategy, and event retention.
- Order states, terminal states, estimated times, and customer notifications.
- Guest tracking access and secure reference/token policy.
- Cancellation, refund, and delayed/failed order workflows.
