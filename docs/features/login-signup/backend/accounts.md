# Customer Accounts

Email and password accounts for the storefront. CMS staff are separate: other
tables, other cookie, and a customer session never opens the CMS.

## API

| Request | Result |
|---|---|
| `POST /api/v1/account` `{ email, password, firstName, lastName, phone? }` | `201` and signs in; `409 email_taken`; `422`; `429` |
| `GET /api/v1/account` | `200 { id, email, firstName, lastName, phone }` or `401` |
| `PUT /api/v1/account` `{ firstName, lastName, phone? }` | `200` |
| `PUT /api/v1/account/password` `{ currentPassword, newPassword }` | `204`; signs out other devices |
| `POST /api/v1/account/session` `{ email, password }` | `200`; `401 invalid_credentials`; `429 too_many_attempts` |
| `DELETE /api/v1/account/session` | `204` |

Other features require a signed-in customer with `current_customer` in
`app/features/customers/dependencies.py`.

## Design

- **Sessions:** random token in an `HttpOnly`, `Secure`, `SameSite=Lax` cookie
  for 30 days; D1 stores only its SHA-256.
- **Signed-in hint:** a second cookie, `crunchicks_signed_in`, is readable by
  the page and holds no secret. Without it the storefront does not ask for the
  account, so guests cost no API or database request.
- **Passwords:** at least 10 characters, hashed as for
  [CMS staff](../../cms/backend/authentication.md).
- **Throttling** within 15 minutes: 5 failed sign-ins per account and address,
  20 per address, and 10 registrations per address.
- **Phone:** US numbers only, stored as `+1XXXXXXXXXX`.

Schema: `backend/migrations/0003_customer_accounts.sql`.

## Limits until the project can send email

- Addresses are not verified, so `email_verified_at` is empty. Never attach
  guest orders to an account because the email matches.
- There is no password reset, and an email cannot be changed.
- Registration reveals whether an email already has an account.

Account deletion and how long data is kept are undecided; they depend on how
orders must be retained.
