# Login / Signup Frontend

With API data, the dialog shows a real form to log in or create an account, the
header links to `/account`, and the session is an `HttpOnly` cookie
(`src/features/account`). See [`../backend/accounts.md`](../backend/accounts.md).

The interactions and localStorage state described below are the mock UI, not an
authenticated session. Real identity/session integration and CMS
authorization are in [`../backend/README.md`](../backend/README.md) and
[`../../cms/backend/README.md`](../../cms/backend/README.md).

The `/signup` route presents a sign-up / log-in modal dialog **in the current page** â€” it does **not** navigate away to a new page. This matches the reference website behavior at https://www.Crunchicks.com/signup.

- Modal appears **in-place** over the current page content
- Background is blurred/scroll-locked while modal is open
- Clicking "Sign Up" from the Header or Rewards page opens the modal **in the current route** (`/signup`)
- The browser URL remains `/signup`; the modal is the UI for that route
- Closing the modal returns focus to the page content at the same route

## Modal Behavior (Reference Website Match)

### Opening the Modal
- **Navigate to `/signup`** â€” modal opens automatically by default
- **Header "Sign Up" button** â€” clicks `/signup`, modal opens
- **Rewards page "Sign Up" link** â€” clicks `/signup`, modal opens (in-page, not new tab)

### Modal State
- `isModalOpen`: Controls whether the modal dialog is rendered
- When `isModalOpen` is `false`, **the modal is not rendered in the DOM** (no empty div taking up space)
- When `isModalOpen` becomes `true`, the modal mounts and body scroll is locked

### Background Blur / Scroll Lock
- When the modal opens, `document.body.style.overflow = "hidden"` is applied
- This creates the "blur" effect and prevents scrolling the underlying page
- When the modal closes, overflow is restored to `""` (initial state)
- This matches the reference website behavior exactly

### Closing the Modal
- Click the close button (Ã—) on the modal dialog
- Click outside the modal dialog area (on the blurred background)
- Press the Escape key
- "Continue as guest" button â€” closes modal, keeps user on `/signup` route
- After closing, the user remains on `/signup` but the modal is gone; they can interact with the page header/navbar

### Email Sign-Up Flow
1. Modal opens with Apple/Google continue options
2. Click "OR" or "Sign up with email" â€” email form appears in-place
3. Type email address, click "Sign Up / Log In"
4. Modal closes, user remains on `/signup`
5. A refresh may restore mock UI state from localStorage; this is demo-only and
   must not be used for authenticated session persistence.

### Interactions That Must Work
- [x] Typing in the Email Address textbox
- [x] Clicking "Continue with Apple" â€” closes modal, returns to page
- [x] Clicking "Continue with Google" â€” closes modal, returns to page
- [x] Clicking "Sign Up / Log In" â€” closes modal, returns to page
- [x] Clicking "Cancel" (secondary button) â€” closes modal
- [x] Clicking "Continue as guest" â€” closes modal, shows guest options
- [x] Clicking the Ã— close button â€” closes modal
- [x] Clicking outside the modal dialog â€” closes modal
- [x] Pressing Escape key â€” closes modal
- [x] Body scroll is locked while modal is open
- [x] Focus is trapped/managed within the modal dialog

## Data & Types

**No disclaimer text** about "simulated sign-up" or "no credentials collected"
is shown in the current UI. The current mock behavior is an implementation
state, not an instruction to keep authentication frontend-only; see the linked
backend contract above.

**`SignupAccount` type**: `{ name: string; email: string; signedIn: boolean }`
- Demo-only mock account state currently uses localStorage under
  `Crunchicks_signup_modal_state`.
- This is not an authenticated session and must be removed/replaced during
  backend integration. Never store session credentials or tokens in
  localStorage; use the approved backend session contract.

**`SignupModalState` type**: Manages `isModalOpen`, `isEmailForm`, `email`, and `account` state
- Currently initialized from and persisted to localStorage for the mock flow.
- Replace mock account persistence with backend-managed session state during
  integration; localStorage may only retain non-sensitive UI preferences.

## Interactions Priority Checklist

| Interaction | Status |
|------------|--------|
| Modal opens on `/signup` route load | âœ… |
| Modal opens from Header "Sign Up" button | âœ… |
| Modal opens from Rewards "Sign Up" link | âœ… |
| Background blur/scroll lock when open | âœ… |
| Typing in email input works | âœ… |
| "Continue with Apple" closes modal | âœ… |
| "Continue with Google" closes modal | âœ… |
| "OR" reveals email form | âœ… |
| "Sign Up / Log In" submits form & closes | âœ… |
| "Cancel" closes modal | âœ… |
| "Continue as guest" closes modal | âœ… |
| Ã— button closes modal | âœ… |
| Clicking outside modal closes modal | âœ… |
| Escape key closes modal | âœ… |
| Body scroll locked while open | âœ… |
| URL stays `/signup` throughout | âœ… |
| Closing modal returns to page content | âœ… |

## Documentation Notes

- **No "simulated" or "demo" text** shown to users â€” the current mock status is
  documented here rather than advertised in the UI
- **Mock localStorage persistence** is currently implemented but is not an
  authentication mechanism; replace it with backend-managed session state.
- **The `/signup` route always renders the modal** â€” there is no "empty" `/signup` page without the modal; the modal is the page UI
- **All component interactions follow the Container-Presenter pattern** with `useSignupModal` hook
- **Reuses existing UI components** (Button, Input, Icon) from `src/components/ui/`

## Screenshots

Below are the reference website screenshots showing the modal in the current page context:

### Signup Modal (open on /signup route)
![Signup Modal](../../../../screenshots/reference/signup-modal-desktop.png)

### Header Sign Up Button
![Header Sign Up](../../../../screenshots/reference/header-signup-desktop.png)

## Known Considerations

- The `/signup` route **always** presents the modal â€” there is no separate "signup page" without the modal
- The URL **remains `/signup`**; the modal is the UI for that route
- Closing the modal does **not** navigate away; the user stays on `/signup` with the modal removed
- Body overflow is managed programmatically (not CSS-only) to match the reference website's blur effect
- All button interactions are simulated (no real auth, no backend calls) but the UI flow matches the reference exactly
