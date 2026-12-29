# Authentication and Account Backend

## Status

Registration, sign-in, sessions, and profiles are implemented with email and
password; see [`accounts.md`](./accounts.md). Email verification and recovery
wait for a domain that can send email. With mock data the sign-up UI is still
simulated.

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

- Whether to add social sign-in later.
- Email/phone verification, recovery, account linking, and guest-to-account
  cart behavior.
- Required account fields, consent handling, and privacy/retention policy.
- What the CMS `editor` role may do; see
  [CMS authentication](../../cms/backend/authentication.md#roles).
