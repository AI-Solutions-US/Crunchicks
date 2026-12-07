---
name: website-research
description: Systematically investigates a deployed website using browser automation and produces structured implementation documentation. Use when discovering routes, inspecting pages, recording design systems, examining interactions, or collecting reference screenshots.
---

# Website Research Skill

## Objective

Convert a deployed reference website into structured, verifiable frontend
requirements.

The output must be detailed enough for another agent to implement the
website without repeatedly rediscovering the reference.

## Prerequisites

- Read the root AGENTS.md.
- Read the Research Agent instructions.
- Read the installed Playwright CLI skill at .agents/skills/playwright-cli/SKILL.md.
- Obtain the reference URL.
- Identify the intended desktop and mobile viewports.

Follow the Playwright CLI skill for exact browser commands and conventions.
Do not invent CLI syntax.

## 1. Route Discovery

Explore the reference website and identify:

- Main navigation links.
- Footer links.
- Nested routes.
- Routes accessible through page actions.
- Redirects.
- Important query parameters.
- Inaccessible or authentication-protected pages.

Create or update:

docs/reference/routes.md

For each route, record:

- URL/path.
- Page name.
- Purpose.
- Access status.
- Shared layout.
- Important navigation relationships.

Do not assume that every route is accessible.

## 2. Page Inspection

Inspect each accessible route.

Record:

- Header and navigation.
- Hero section.
- Main content sections.
- Repeated content patterns.
- Sidebar and footer.
- Cards, forms, tables, and other UI elements.
- Page-specific layouts.

Capture screenshots at consistent viewport dimensions.

Save them under:

screenshots/reference/

Use descriptive filenames:

home-desktop.png
home-mobile.png
menu-desktop.png
restaurant-details-desktop.png

Do not capture duplicate screenshots without a reason.

## 3. Design System Extraction

Inspect the visual properties of representative elements.

Record:

### Colors
- Primary colors.
- Secondary colors.
- Background colors.
- Text colors.
- Border colors.
- Status colors.

### Typography
- Font families.
- Font sizes.
- Font weights.
- Line heights.
- Letter spacing.

### Layout
- Maximum content width.
- Container behavior.
- Grid columns.
- Sidebar widths.
- Section spacing.
- Responsive breakpoints.

### Components
- Border radius.
- Shadows.
- Borders.
- Button dimensions.
- Input dimensions.
- Card dimensions.

Create or update:

docs/reference/design-system.md

Prefer measured or computed values over visual guesses.

## 4. Component Inventory

Identify reusable components.

Examples:

- Navbar
- Footer
- Restaurant card
- Food item card
- Search bar
- Category selector
- Cart summary
- Order status indicator
- Dashboard sidebar
- Data table
- Modal
- Form controls

Create or update:

docs/reference/components.md

For each component, document:

- Name.
- Purpose.
- Where it appears.
- Important visual properties.
- Variants.
- Interactive behavior.

## 5. Interaction Inspection

Inspect important interactive elements.

For each interaction, record:

- Starting page.
- Element.
- User action.
- Observed result.
- Navigation or state change.
- Any relevant edge cases.

Examples:

- Clicking a restaurant card.
- Selecting a food category.
- Adding an item to the cart.
- Changing item quantity.
- Opening a dashboard menu.
- Applying a filter.
- Submitting a form.

Create or update:

docs/reference/interactions.md

Do not infer real backend behavior from a frontend response.

## 6. Asset Inventory

Identify assets that are visibly used by the reference:

- Images.
- Logos.
- Icons.
- Fonts.
- Illustrations.
- Background graphics.

Create or update:

docs/reference/assets.md

Record the asset's location, purpose, and dimensions when known.

Only reuse assets when the project has permission to do so.
Do not bypass access controls or copy protected material without authorization.

## 7. Responsive Inspection

Inspect representative pages at desktop, tablet, and mobile widths.

Record:

- Navigation changes.
- Grid changes.
- Stacking behavior.
- Hidden or collapsed sections.
- Overflow behavior.
- Mobile-specific controls.

Update the relevant page and design documentation.

## 8. Evidence and Confidence

For every important observation, distinguish:

- Observed: directly verified in the browser.
- Inferred: strongly suggested by the visible interface.
- Unknown: could not be determined.

Do not present inferred or unknown behavior as fact.

## 9. Research Completion

Before finishing:

- Check that all discovered routes are documented.
- Check that important shared components are documented.
- Check that major interactions are documented.
- Check that reference screenshots are saved.
- Identify pages or states that could not be inspected.
- Avoid repeating already completed browser exploration.

The final output should summarize findings and unresolved gaps.