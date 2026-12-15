# Authentication and Account Backend

## Status

Real account authentication and session management are in scope. No identity
provider or backend authentication implementation has been selected or built.
The current frontend sign-up/sign-in UI is simulated and must not be treated as
an authenticated session.

This document covers customers. CMS staff sign-in is implemented separately; see
[`../../cms/backend/authentication.md`](../../cms/backend/authentication.md).

## Responsibilities

- Register/authenticate users using approved identity methods.
- Verify account ownership where required and support account recovery.
- Create, refresh, validate, and revoke backend-owned sessions.
- Return the minimum account/profile data required by the storefront.
- Enforce account ownership for cart, orders, rewards, and CMS resources.
- Enforce CMS roles and permissions on every protected API request.

## Operations to contract

- Register or begin sign-in.
- Complete the approved verification/challenge.
- Read current session/account.
- Sign out and revoke the session.
- Initiate and complete recovery.
- Authorize CMS actions through server-side role/permission checks.

Exact paths, verification steps, request/response fields, and session topology
must follow the selected identity provider and be documented before
implementation.

## Security requirements

- Never trust a client-provided user ID or role as authorization.
- Prefer secure backend-managed `HttpOnly`, `Secure`, `SameSite` session
  cookies. If cross-origin cookie use is selected, define strict CORS and CSRF
  protections.
- Do not store passwords, access tokens, or session secrets in localStorage or
  browser logs.
- Apply rate limits and abuse protections to authentication/recovery flows.
- Store only necessary profile data and follow the approved retention policy.

## Unresolved decisions

- Identity provider and supported sign-in methods (email/OTP, password,
  social providers, or a combination).
- Email/phone verification, recovery, account linking, session expiry, and
  guest-to-account cart behavior.
- Required account fields, consent handling, and privacy/retention policy.
- CMS roles, scopes, and administrative account lifecycle.
