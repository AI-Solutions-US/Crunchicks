# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Customers** ordering food for pickup from a chosen Crunchicks restaurant.
  They find a restaurant, browse its menu, customize items, place an order and
  track it until it is ready. Guests may order without an account. Customers
  use phones and desktops in roughly equal measure (confirmed 2026-12-23), so
  both layouts are first-class.
- **Restaurant staff** using the `/cms` console to run restaurants, products,
  product options, prices and incoming orders. Admins edit; editors are
  read-only for now.

## Product Purpose

Crunchicks is a full-stack restaurant ordering platform: a customer storefront
and an authenticated operations CMS. Success means a customer can get from
"choose a restaurant" to a paid, tracked pickup order without friction, and
staff can keep menus, prices and orders accurate without developer help.

## Positioning

Open decision (2026-12-23): what sets Crunchicks apart has not been decided.
Do not invent positioning claims in copy.

## Operating Context

- Customers order for pickup at a specific restaurant; menus, prices and
  availability are per restaurant.
- Staff work the CMS during service: the order list refreshes every 15 seconds
  and they move orders through received → preparing → ready → completed.
- Bulk catalog changes arrive as CSV imports; single changes are made in CMS
  forms.

## Capabilities and Constraints

- Working with the backend: restaurant search and selection, menu and product
  customization, a browser-stored bag priced by the server, customer accounts,
  pickup orders with order history and live tracking, and the CMS (staff
  sign-in, orders, restaurants, products, product options, prices, CSV import).
- Online ordering is switched off until payment (Stripe hosted checkout) is
  connected.
- Not built yet: payment, courier delivery, offers and promo codes, rewards
  points, CMS image uploads, email verification and password reset. Their
  storefront screens are mocks and must never present mock results as real.
- The frontend runs on mock data by default; `NEXT_PUBLIC_DATA_SOURCE=api`
  switches it to the backend.
- Catering is out of scope. Ordering from several restaurants in one bag is
  undecided.
- Stack (existing): Next.js 16, React 19, TypeScript, Tailwind CSS 4; FastAPI
  on Cloudflare D1; hosted on Cloudflare Workers.

Status and sequencing: `docs/implementation-plan.md`,
`docs/requirements-and-data.md`.

## Brand Commitments

- Name: Crunchicks.
- The storefront reconstructs the Popeyes ordering experience: page structure,
  section order, flows, component anatomy and interaction patterns follow the
  observations in `docs/reference/`. This is binding for the UI revamp, which
  refines rather than replaces that layout.
- Popeyes informs interaction patterns only. Never use Popeyes logos,
  photography, copy, product names or fonts. Crunchicks menu content comes from
  the client.
- The brand colors live as tokens in `frontend/app/globals.css`; exact brand
  hex values are unconfirmed.

## Evidence on Hand

- Client menu-board images (six, received 2026-12-11):
  `docs/reference/client-provided-images/menu/`, transcribed in
  `docs/features/menu/backend/database/client-menu-evidence.md`. Two prices
  conflict (Loaded Fries Combo, Fish Sandwich).
- Demo catalog in D1: 3 placeholder restaurants, 9 categories, 40 products,
  225 prices. Not client-approved.
- Partial observation of the live Crunchicks online ordering page (Rochester,
  NY): `docs/features/menu/frontend/catalog-research.md`.
- Popeyes reference observations: `docs/reference/`.
- Absent, do not fabricate: approved product photography, brand font, customer
  counts, ratings, testimonials, press, real store addresses and hours.
  Current art is original illustration standing in for approved imagery.

## Product Principles

1. Ordering first: every screen moves a customer toward a correct pickup order.
2. The server is the authority on prices, totals and order state; the UI never
   shows a mock or failed result as success.
3. Familiar over novel: the reference's proven layout and interactions stay;
   improvements come from craft, clarity and motion.
4. Per-restaurant truth: show menus, prices and availability only for the
   selected restaurant.
5. Staff tools favor accuracy and speed over decoration.

## Accessibility & Inclusion

WCAG 2.2 AA (confirmed 2026-12-23) for the storefront and the CMS. Every
animation needs a reduced-motion fallback.
