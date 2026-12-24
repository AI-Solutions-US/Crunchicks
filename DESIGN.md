---
name: Crunchicks
description: Pickup ordering storefront and staff CMS, built on the Popeyes ordering layout with the Crunchicks brand
colors:
  brand: "#f47b20"
  brand-dark: "#d9600c"
  brand-deep: "#e8501f"
  brand-action: "#c2410c"
  brand-action-dark: "#9a3412"
  teal: "#007a76"
  teal-dark: "#005f5c"
  offer-teal: "#01847e"
  cream: "#fff4e3"
  cream-deep: "#ffe8c8"
  surface: "#f5f3f0"
  surface-soft: "#fff8ef"
  background: "#ffffff"
  text-primary: "#212121"
  text-secondary: "#625d58"
  border: "#e6e1da"
  success: "#277a3e"
  error: "#b42318"
typography:
  display:
    fontFamily: "Trebuchet MS, Segoe UI, system-ui, -apple-system, sans-serif"
    fontSize: "3rem"
    fontWeight: 700
    lineHeight: 0.95
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Trebuchet MS, Segoe UI, system-ui, -apple-system, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.015em"
  title:
    fontFamily: "Trebuchet MS, Segoe UI, system-ui, -apple-system, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: "-0.015em"
  body:
    fontFamily: "Trebuchet MS, Segoe UI, system-ui, -apple-system, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Trebuchet MS, Segoe UI, system-ui, -apple-system, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 700
    lineHeight: 1.25
  script:
    fontFamily: "Segoe Script, Brush Script MT, Segoe Print, cursive"
    fontSize: "1.75rem"
    fontWeight: 400
rounded:
  md: "6px"
  lg: "8px"
  xl: "12px"
  2xl: "16px"
  full: "9999px"
spacing:
  2: "8px"
  3: "12px"
  4: "16px"
  5: "20px"
  6: "24px"
  10: "40px"
components:
  button-primary:
    backgroundColor: "{colors.brand-action}"
    textColor: "{colors.background}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "0 20px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.brand-action-dark}"
  button-primary-disabled:
    backgroundColor: "{colors.border}"
    textColor: "{colors.text-secondary}"
  button-secondary:
    backgroundColor: "{colors.background}"
    textColor: "{colors.text-primary}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "0 20px"
    height: "44px"
  button-secondary-hover:
    textColor: "{colors.brand-action}"
  button-ghost:
    textColor: "{colors.text-primary}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "0 20px"
    height: "44px"
  button-ghost-hover:
    backgroundColor: "{colors.surface}"
  card:
    backgroundColor: "{colors.background}"
    rounded: "{rounded.2xl}"
  input:
    backgroundColor: "{colors.background}"
    textColor: "{colors.text-primary}"
    typography: "{typography.body}"
    rounded: "{rounded.lg}"
    padding: "0 16px"
    height: "48px"
---

# Design System: Crunchicks

## Overview

**Creative North Star: "The Hot Counter"**

Ordering at Crunchicks should feel like stepping up to a busy, well-run
counter: the food is right there, the menu board is easy to read, and the
person taking your order is quick and sure of themselves. The mood is bold,
crunchy and confident. Headlines are heavy and short, the brand orange carries
energy, and every screen keeps the next ordering step in plain sight.

The structure is not ours to reinvent. Page layout, section order, flows,
component anatomy and interactions follow the Popeyes reference recorded in
`docs/reference/`. The revamp earns its boldness through craft: sharper
hierarchy, cleaner spacing, complete states, and motion that makes ordering
feel fast. It never moves sections, adds new ones, or swaps the reference
patterns for trendier ones.

Surfaces stay mostly flat. Food art and the orange brand moments carry the
warmth; the chrome around them stays quiet so the food and the order action
read first.

**Key Characteristics:**
- Heavy 700-weight headings and labels; regular 400 body text
- Action Orange for actions and orange text, Fryer Orange for the wordmark, hero and art, teal for offers and secondary accents
- Warm off-white surfaces (cream, surface) separate sections instead of shadows
- Pill-shaped buttons, softly rounded cards
- Layout locked to the reference; refinement only

## Colors

A warm palette: one energetic orange, a cool teal counterweight, and
cream-tinted neutrals so white space never feels clinical.

### Primary
- **Fryer Orange** (#f47b20): the wordmark, hero backgrounds and brand art. Brand moments only; never button fills or orange text.
- **Fryer Orange Dark** (#d9600c): brand gradients and art shading; not an action color.
- **Ember** (#e8501f): deeper orange for gradients and hero art.
- **Action Orange** (#c2410c): primary buttons, orange text, links and active states; 5.1:1 with white and on white.
- **Action Orange Dark** (#9a3412): hover and pressed state of primary buttons and action text; about 7.3:1 with white.

### Secondary
- **Counter Teal** (#007a76): secondary accents and links on light surfaces.
- **Counter Teal Dark** (#005f5c): hover state of teal elements.
- **Offer Teal** (#01847e): offer card tags, as observed on the reference.

### Neutral
- **Ink** (#212121): primary text.
- **Smoked Brown** (#625d58): secondary text, captions, disabled text.
- **Crumb Line** (#e6e1da): borders and dividers.
- **Paper** (#ffffff): page background and cards.
- **Flour** (#f5f3f0): section and footer backgrounds, ghost-button hover, menu navigator hover.
- **Cream** (#fff4e3), **Cream Deep** (#ffe8c8), **Butter** (#fff8ef): warm promotional panels and subnavigation.

### Status
- **Success** (#277a3e) and **Error** (#b42318): validation and order states only.

### Named Rules

**The Orange Contrast Rule.** Action Orange (#c2410c) measures about 5.1:1
with white and on white, clearing WCAG 2.2 AA (4.5:1) for button-size text;
use it for every primary button fill and for orange text, links and active
states. Action Orange Dark (#9a3412) reaches about 7.3:1 for hover and pressed
states. Fryer Orange (#f47b20, about 2.7:1 with white) and Fryer Orange Dark
(#d9600c, about 3.7:1) stay for the wordmark, hero backgrounds and art only;
never set white-on-orange labels or small orange text in them.

**The One Orange Rule.** Orange marks the action or the brand moment on a
screen. Status, decoration and secondary emphasis use teal, ink or the
neutrals.

## Typography

**Sans (display, body and labels):** Trebuchet MS, falling back to Segoe UI
and the system sans. A humanist sans with a sturdy bold that reads well on
menus. It stands in for an approved brand typeface, which the client has not
supplied.

**Script:** Segoe Script, falling back to Brush Script MT and Segoe Print,
used only for the "Rewards" wordmark in the header.

### Hierarchy
- **Display** (700, 3rem and up to the hero size, line-height 0.95, -0.02em): hero headlines; uppercase on the home carousel.
- **Headline** (700, 1.5rem, 1.2, -0.015em): page and section titles.
- **Title** (700, 1.25rem, 1.3, -0.015em): card and modal titles, product names in the picker.
- **Body** (400, 1rem, 1.5): descriptions and paragraphs; 0.875rem for dense UI such as cart rows and the CMS.
- **Label** (700, 0.875rem): buttons, navigation, option tiles, prices.

**The Heavy Headline Rule.** Headings and labels are 700. Weight is part of
the brand voice; hierarchy comes from size steps, not from lighter weights.

## Layout

- Main content width 1120px, centred; wide bands (carousels, hero art) run to
  1440px or full bleed.
- Tailwind breakpoints: 640px (`sm`), 768px (`md`, the main desktop switch),
  1024px (`lg`), 1280px (`xl`). Phones and desktops are equal priorities.
- Spacing on a 4px base. Common rhythm: 8–16px gaps inside components, 20–24px
  padding in cards and buttons, 40px between page sections.
- A fixed bottom navigation bar on mobile; the page keeps 100px of bottom
  scroll padding for it. Sticky headers use 120px top scroll padding so anchor
  jumps clear them.
- Menu sections use a sticky sidebar on desktop and sticky tabs on mobile.

## Elevation & Depth

Mostly flat. Sections separate by surface color (Paper, Flour, Cream) and
hairline Crumb Line borders. Shadows are reserved for things that float.

**Shadow Vocabulary:**
- **Crumb shadow** (`0 1px 4px rgba(32,22,14,.08)`): resting cards and tiles that need a slight edge on Flour backgrounds.
- **Small** (Tailwind `shadow-sm`): sticky bars, carousel controls.
- **Floating** (Tailwind `shadow-xl` to `shadow-2xl`): modals, the product picker, menus and drawers.

**The Things That Float Rule.** Only modals, drawers, menus, sticky bars and
carousel controls cast real shadows. Cards in a grid stay flat or use the
Crumb shadow.

## Shapes

- **Pill** (full radius): every button, chips, the location banner controls.
- **Softly rounded cards** (16px): content cards and panels; 12px on smaller tiles.
- **Inputs and option tiles** (8px).
- **Offer cards** (8px card, 4px CTA), as observed on the reference.
- Focus ring: a 3px Ink outline with a 2px Paper halo, offset 2px, on every focusable element; the two tones keep it at 3:1 or better on Paper, Flour, and orange surfaces.

## Components

### Buttons
Confident pills that always look pressable.
- **Primary:** Action Orange fill, white 14px bold label, 44px minimum height, 20px side padding; hover Action Orange Dark; disabled Crumb Line fill with Smoked Brown text and a not-allowed cursor. See The Orange Contrast Rule.
- **Secondary:** white fill, Crumb Line border, Ink label; hover turns border and label Action Orange.
- **Ghost:** no fill, Ink label; hover Flour fill.
- Color changes transition; buttons do not move on hover.

### Cards
Flat white panels with a Crumb Line border and 16px corners. Promotional
cards switch to Cream or teal-tinted fills with art on top, then label, title,
one sentence and a pill button.

### Inputs
48px tall, 8px corners, Crumb Line border, 16px side padding, 16px text;
border turns Fryer Orange on focus. Placeholder text in Smoked Brown.

### Navigation
- **Header:** white bar with a hamburger, three text links (Menu, Restaurants, Offers), the centred wordmark, and on the right the script Rewards link, an ink Sign Up outline pill and an Action Orange Bag pill.
- **Mobile bottom bar:** five icon-and-label tabs (Home, Offers, Menu, Rewards, Bag); the active tab is orange.
- **Footer:** Flour background, wordmark and short description, four link columns, social icons, legal line and disclaimer.

### Product picker (signature component)
A route-backed modal over the menu: dimmed and blurred backdrop, product art
at the top, a bold title, price and calories, description, then option groups
as bordered tiles with a selected state. A sticky footer holds the quantity
stepper and a full-width orange "Add to Bag" button showing the total.

### Quantity stepper
Round minus and plus buttons around the count; minus disables at the minimum.

## Do's and Don'ts

### Do:
- **Do** follow the page structure, section order and interactions in `docs/reference/` for every storefront screen.
- **Do** take every color and font from the tokens in `frontend/app/globals.css`.
- **Do** keep headings and labels at weight 700.
- **Do** give every interactive element the 3px focus ring and a visible hover state.
- **Do** name the properties you transition (`transition-colors`, `transition-transform`) and give every animation a `prefers-reduced-motion` fallback.
- **Do** keep primary buttons at least 44px tall.

### Don't:
- **Don't** use Popeyes logos, photography, copy, product names or fonts.
- **Don't** add, remove or reorder reference sections as part of a visual revamp.
- **Don't** use Fryer Orange for button fills, links, labels or white-on-orange text; use Action Orange for actions and orange text.
- **Don't** use `transition-all`, or animate `width`, `height`, `top` or `left`.
- **Don't** put shadows on grid cards beyond the Crumb shadow.
- **Don't** invent ratings, customer counts, testimonials or prices.
