# Initial Implementation Plan

## Evidence basis

This plan covers features supported by direct observation of the public Crunchicks website.
Catering is explicitly excluded from scope.

## Proposed frontend features

1. **Homepage**
   - Shared header/footer
   - Promotional carousel
   - Pickup/delivery entry points
   - Crowd-favorite product cards
   - Promotional content cards
   - Cookie/privacy dialog

2. **Restaurant discovery**
   - Store-locator page or modal
   - Pickup/delivery switch
   - Address or place search
   - Near-me action
   - Restaurant result list
   - Selected-location state

3. **Menu browsing**
   - Menu landing page
   - Single-page section browsing (one route renders every category)
   - Sticky category navigator with scroll-spy and `?sectionId` sync
   - Promotional menu banner
   - Location availability notice

4. **Product details and customization**
   - Route-backed product modal over the current menu page
   - Product image and name
   - Item options and quantity, when present
   - Price and availability
   - Add-to-bag action

5. **Offers**
   - Offers landing page
   - Promo-code entry
   - Location-dependent cards
   - Offer detail or location callback

6. **Cart and ordering entry**
   - Shopping-bag view
   - Pickup/delivery selection
   - Item quantity and summary
   - Checkout entry
   - No real payment or external transaction

7. **Supporting customer pages**
   - Rewards
   - FAQs
   - Support
   - Company and Our Story
   - Gift cards
   - Foundation
   - Nutrition and allergen information
   - Legal and policy pages

## Shared components

- Header and mobile bottom navigation
- Footer
- Location selector/modal
- Carousel
- Promotional card
- Product card
- Menu category card
- Menu section navigator (desktop sidebar / mobile tabs)
- Product detail modal
- Offer card
- Cookie/privacy dialog
- Bag indicator and bag summary

## Dependencies

1. Design system and responsive shell
2. Header, footer, and navigation
3. Mock location data and location state
4. Menu and category data
5. Product/picker data
6. Offers data
7. Cart state
8. Supporting page content

## Suggested implementation order

1. Theme, typography, and layout shell
2. Header, mobile navigation, footer, and homepage
3. Single-page menu sections, scroll-spy, and product modal routing
4. Product modal content and mock data
5. Location selector and selected-location state
6. Offers and location callbacks
7. Bag/cart summary and checkout entry
8. Supporting customer pages

## Out of scope

- Catering routes and pages
- Real payments
- Real authentication
- Real purchases
- External fulfillment requests
- CMS/admin screens

## Missing information

- Exact brand hex values
- Tablet/intermediate breakpoints
- Address search results in this environment
- Item-specific customization fields
- Backend APIs and persistence
- Full cart/checkout behavior
- Authenticated loyalty state after login was verified as a `0 Points` account; redemption and order-dependent behavior require a funded/active order history

