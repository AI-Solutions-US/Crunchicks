# Checkout, Orders, and Payments Backend

## Status

Order placement and payment orchestration are target features. There is no
backend checkout or payment implementation. Provider and business decisions
remain open; do not connect live payment or fulfillment services until approved
and configured.

## Responsibilities

- Revalidate cart lines, store, fulfillment eligibility, prices, discounts,
  fees, and taxes before submission.
- Create an order exactly once despite network retries or repeated user
  submissions.
- Coordinate payment authorization/capture with the approved payment provider.
- Persist order and payment state transitions and reconcile provider events.
- Return a stable order reference and displayable status to the frontend.
- Keep provider secrets and webhook verification in the backend.

## Target flow to contract

1. Frontend requests a fresh server-calculated checkout quote.
2. Customer confirms the order and submits with a documented idempotency key.
3. Backend validates the request and creates a pending order/payment attempt.
4. Backend returns the provider-approved secure payment handoff; the browser
   collects only provider-hosted/tokenized payment details.
5. Backend verifies provider callbacks/webhooks and transitions order/payment
   state. A browser redirect alone is not proof of payment.
6. Frontend displays success, pending, failure, and retry states from backend
   state.

The exact state machine and HTTP contract must be approved and documented
before implementation.

## Safety and integrity requirements

- Never accept or log raw card data in application APIs.
- Do not trust browser totals, client-supplied order status, or unverified
  provider redirects.
- Use idempotency, transaction boundaries, webhook signature verification,
  replay protection, and reconciliation appropriate to the selected provider.
- Use provider sandbox credentials in development/tests; production side
  effects require explicit release configuration.
- Do not place an order before the backend confirms the required payment state
  and business rules.

## Unresolved decisions

- Payment provider, permitted payment methods, capture/refund/void behavior,
  hosted fields/checkout, and webhook event model.
- Tax, fee, discount, tip, order cancellation, and quote expiry policies.
- Order states, fulfillment provider, estimated completion time, and
  cancellation/refund ownership.
- Multi-store checkout behavior and whether an order can span restaurant IDs.
- Customer contact, receipt delivery, and privacy/retention rules.

Shared boundaries are in
[`../../../architecture/system-integration.md`](../../../architecture/system-integration.md).
