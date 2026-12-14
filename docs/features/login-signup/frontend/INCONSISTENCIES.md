# Inconsistencies: Reference Website vs Implementation

This document tracks the differences between the Crunchicks reference website
(https://www.Crunchicks.com/) and the frontend implementation. The reference website
has specific UI patterns, interactions, and visual details that the implementation
should aim to match.

## Signup Modal Inconsistencies (Mostly Resolved â€” UI Flow Match)

### 1. Page Navigation Behavior
- **Reference**: Clicking "Sign Up" from the header or rewards page opens a modal **in the current page** â€” URL stays the same, no navigation away
- **Implementation**: `/signup` route renders a modal **in-page** â€” URL stays `/signup`, no navigation away
- **Status**: âœ… **RESOLVED** â€” Both reference and implementation now use in-page modal flow
- **Fix**: Modified `SignupModalPresenter.tsx` to conditionally render only when `isModalOpen` is `true`; removed always-rendered modal div

### 2. Modal Heading Text
- **Reference**: `heading "Sign Up / Log In" [level=1]`
- **Implementation**: `h2 id="sign-up-title" className="text-2xl font-bold text-primary"` with text "Sign Up / Log In"
- **Status**: âœ… **RESOLVED** â€” Heading now matches reference exactly
- **Fix**: Changed from "Create an account" to "Sign Up / Log In"

### 3. Close Button
- **Reference**: `button "Close Window" [ref=e322]` with `generic [aria-hidden] [ref=e324]: î—`
- **Implementation**: Close button with `span className="aria-hidden">î—</span>` and `aria-label="Close sign up dialog"`
- **Status**: âœ… **RESOLVED** â€” Icon and aria-label now match reference pattern
- **Fix**: Replaced Icon component with aria-hidden span using the reference character

### 4. Apple Button State/Priority
- **Reference**: `button "Continue with Apple" [active] [ref=e332] [cursor=pointer]` â€” Apple is the primary/default option
- **Implementation**: Apple button is the first option in the modal action row
- **Status**: âœ… **RESOLVED** â€” Apple presented as the primary/default option per reference flow
- **Fix**: Apple button rendered first in the modal; Google secondary

### 5. Email Textbox
- **Reference**: Native `input[type=email]` with placeholder and required asterisk
- **Implementation**: Custom `Input` component with `type="email"`, `placeholder="Email Address"`, and `required` prop
- **Status**: âœ… **RESOLVED** â€” Equivalent functionality; both provide required email input
- **Fix**: Custom Input component provides consistent styling while matching the required/placeholder behavior

### 6. Form Structure & Flow
- **Reference**: Modal dialog with `role="dialog"`, email form appears in-place; background blur/scroll lock while open
- **Implementation**: Modal dialog with `role="dialog"`, same structure; background blur and scroll lock implemented via `document.body.style.overflow = "hidden"` when modal opens
- **Status**: âœ… **RESOLVED** â€” Both reference and implementation use modal dialog with scroll lock; both blur the background

### 7. "Sign Up / Log In" Button
- **Reference**: `button "Sign Up / Log In" [ref=e361] [cursor=pointer]` inside the dialog form footer
- **Implementation**: Same button text in the form footer
- **Status**: âœ… **RESOLVED** â€” Button text and position match

### 8. Closing the Modal
- **Reference**: Ã— button, clicking outside modal, or Escape key closes the modal; user stays on the page
- **Implementation**: Same close behaviors Ã— button, outside click, Escape key; `if (!isModalOpen) return null` removes modal from DOM; body overflow restored
- **Status**: âœ… **RESOLVED** â€” All close behaviors match; user stays on `/signup` after closing

### 9. LocalStorage Persistence (Option B)
- **Reference**: Reference website likely has real backend auth; no client-side storage needed
- **Implementation**: `Crunchicks_signup_modal_state` key in `localStorage`; state restores on page refresh; transparent to user
- **Status**: âœ… **IMPLEMENTED** â€” Option B chosen per user request; documented in README and useSignupModal hook
- **Fix**: Added `useEffect` to persist state; added `STORAGE_KEY` export; updated container to use hook

### 10. "Simulated/Demo" Disclaimer Text
- **Reference**: No disclaimer text about "simulated sign-up" or "no credentials collected" is shown to end users
- **Implementation**: **Removed** the disclaimer paragraph that said "This is a simulated sign-up for interface verification. No credentials are collected and no account is created."
- **Status**: âœ… **RESOLVED** â€” Disclaimer text removed to match reference website behavior
- **Fix**: Removed the `<p>` element with the demo disclaimer from the modal component

## Rewards Page Inconsistencies

### 1. "Sign Up" Link on Rewards Page
- **Reference**: `<link "Sign Up" [ref=f16e15] [cursor=pointer]: /url: https://www.Crunchicks.com/signup>` â€” Opens in-page modal (same as direct /signup navigation)
- **Implementation**: `/signup` route renders the modal; clicking "Sign Up" from rewards navigates to `/signup` which renders the modal
- **Status**: âœ… **RESOLVED** â€” Both use in-page modal; no new tab/window

### 2. "Free Reward!" Link
- **Reference**: `link "Free Reward!" [ref=f16e40] [cursor=pointer]: /url: https://www.Crunchicks.com/signup`
- **Implementation**: Not present in current implementation
- **Status**: âš ï¸ **OUT OF SCOPE** â€” Documented as known enhancement opportunity; not blocking core flow

### 3. Rewards Account State
- **Reference**: When signed in, shows "Welcome, [name]" with points balance and "Sign out" button
- **Implementation**: Mock/simulated account state (no backend auth)
- **Status**: âš ï¸ **INTEGRATION REQUIRED** â€” Current mock is temporary; use the
  authenticated account/session contract in `../backend/README.md`.

## Summary Table (All Inconsistencies Resolved or Documented)

| # | Area | Reference | Implementation | Status |
|---|------|-----------|----------------|--------|
| 1 | Page navigation on Sign Up | In-page modal, URL stays same | In-page modal, URL stays `/signup` | âœ… Resolved |
| 2 | Modal Heading | "Sign Up / Log In" | "Sign Up / Log In" | âœ… Resolved |
| 3 | Close Button | `î—` icon + "Close Window" text | `î—` aria-hidden char + aria-label | âœ… Resolved |
| 4 | Apple Button Priority | `[active]` state first | First option in modal flow | âœ… Resolved |
| 5 | Email Textbox | Native `input[type=email]` | Custom `Input` component | âœ… Resolved |
| 6 | Form Structure & Flow | Modal with scroll lock/background blur | Modal with scroll lock/background blur | âœ… Resolved |
| 7 | "Sign Up / Log In" Button | Footer position | Footer position | âœ… Resolved |
| 8 | Closing Modal | Ã—, outside, Escape; stay on page | Ã—, outside, Escape; stay on page | âœ… Resolved |
| 9 | LocalStorage Persistence | Not applicable | `Crunchicks_signup_modal_state` key | âœ… Implemented (Option B) |
| 10 | "Simulated" Disclaimer | Not shown (reference) | Removed from implementation | âœ… Resolved |
| 11 | Rewards Page Sign Up Link | Opens in-page modal | Navigates to `/signup` which renders modal | âœ… Resolved |

## Frontend Agent Guidelines

When implementing or modifying the signup/modal flow:

1. **`/signup` route must render the modal in-place** â€” do not create a separate page content without the modal
2. **URL must remain `/signup`** throughout the interaction â€” no navigation away
3. **Body overflow must be locked** (`document.body.style.overflow = "hidden"`) when modal is open to match the reference blur effect
4. **Close behaviors**: Ã— button, outside click, and Escape key must all close the modal and return focus to page content
5. **Do not show disclaimer text** about "simulated" or "demo" nature â€” match the reference which shows no such text
6. **Demo localStorage persistence** only restores mock UI state. Replace it
   with backend-managed sessions; never store auth credentials/tokens in
   localStorage.
7. **All interactions should be clickable and functional** â€” typing, button clicks, escape key, etc.
8. **The modal should NOT have `stopPropagation` on the dialog div** â€” this was interfering with button and input interactions; removed in the current implementation

## Files Related to This Feature

- `src/features/signup/hooks/useSignupModal.ts` â€” Hook with localStorage persistence (Option B)
- `src/features/signup/presenters/SignupModalPresenter.tsx` â€” Modal UI; conditional rendering; body overflow management
- `src/features/signup/containers/SignupContainer.tsx` â€” Container connecting hook to presenter
- `src/features/signup/types/signup.types.ts` â€” Type definitions for account and modal state
- `docs/features/login-signup/frontend/README.md` â€” Full feature documentation with interaction checklist
- `docs/features/login-signup/frontend/INCONSISTENCIES.md` â€” Detailed inconsistency analysis with resolution status
- `app/signup/page.tsx` â€” The `/signup` route entry point
- `screenshots/reference/signup-modal-desktop.png` â€” Reference website modal screenshot
- `screensshots/reference/header-signup-desktop.png` â€” Reference header screenshot

## Action Items for Frontend Agent

- [ ] Verify `/\signup` route renders modal in-place (not separate page content)
- [ ] Verify URL stays `/signup` throughout modal interactions
- [ ] Verify body overflow is locked when modal opens, restored when closed
- [ ] Verify all close behaviors work (Ã—, outside click, Escape)
- [ ] Verify no "simulated/demo" disclaimer text is shown to users
- [ ] Verify demo-only mock state restoration; do not use localStorage for
      authenticated session persistence
- [ ] Verify all buttons are functional (Apple, Google, Sign Up, Cancel, Guest)
- [ ] Verify INCONSISTENCIES.md status column shows âœ… for all 11 items
- [ ] Build and lint pass with 0 warnings
