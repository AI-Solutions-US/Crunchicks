# Order Tracking Backend

## Status

Implemented for pickup orders. Staff move an order through its states in the CMS,
`GET /api/v1/orders/{id}` returns its status history, and signed-in customers list
their orders with `GET /api/v1/account/orders`. The contract is in
[`orders.md`](../../checkout/backend/orders.md). There is no courier or other
outside status source, and no notifications. The rest of this document is the wider
target.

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
- Customer notifications.
- Cancelling by the customer, refunds, and delayed or failed orders.
