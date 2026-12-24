# CMS Staff Sign-in

## Scope

Staff accounts for `/cms` only. Customer accounts are separate; see
[`../../login-signup/backend/accounts.md`](../../login-signup/backend/accounts.md).

## API

| Request | Result |
|---|---|
| `POST /api/v1/cms/session` `{ email, password }` | `200` with the user and a session cookie; `401 invalid_credentials`; `429 too_many_attempts` |
| `GET /api/v1/cms/session` | `200 { id, email, displayName, role }` or `401` |
| `DELETE /api/v1/cms/session` | `204`; revokes the session |
| `PUT /api/v1/cms/session/password` `{ currentPassword, newPassword }` | `204`; signs out the account's other sessions |

Protected endpoints depend on `current_staff` or `require_role(...)` in
`app/features/staff/dependencies.py`.

## Roles

`admin` and `editor` are an initial proposal, to be confirmed by the project
owner.

| | editor | admin |
|---|---|---|
| View the CMS, change own password | Yes | Yes |
| View orders and ordering settings; move an order to its next status | Yes | Yes |
| Change ordering settings | No | Yes |
| Add, edit, and hide restaurants and products; change prices ([`catalog-editing.md`](./catalog-editing.md)) | No | Yes |
| Replace restaurant or menu data by CSV import, restore an earlier menu | No | Yes |
| Manage staff accounts, see the activity log | No | Yes |

For now only `admin` is designed for. The `editor` role keeps read-only access
until its rules are decided.

## Design

- **Sessions:** random token in an `HttpOnly`, `Secure`, `SameSite=Lax` cookie;
  D1 stores only its SHA-256. Sessions end after 12 hours. Disabling an account
  ends its sessions immediately.
- **Passwords:** PBKDF2-SHA256 with 100,000 iterations, the Cloudflare Workers
  maximum. That is below current guidance for human-chosen passwords, so the
  account tool generates random ones and chosen ones need 12 characters.
- **Throttling:** 5 failures per account and address, or 20 per address, within
  15 minutes return `429`. The owner is not locked out from another address.
- **Cross-site requests:** writes need `Sec-Fetch-Site: same-origin` when the
  header is present, on top of the `SameSite` cookie.
- **Client address:** the API trusts `X-Client-IP` because only the frontend
  proxy can reach it, and the proxy always sets it from `CF-Connecting-IP`. If
  the API ever becomes public, this must change.
- **Audit:** `audit_events` records sign-ins and password changes by staff ID.
- The frontend redirects signed-out visitors to `/cms/login`, but the API is
  what enforces access.

## Creating accounts

Admins add people, change roles, disable accounts, and issue new passwords under
**Staff** in the CMS; see [`operations.md`](./operations.md#staff-accounts). The
command below is for the first admin, or when no admin can sign in.

From `backend/`:

```bash
python -m scripts.d1.staff owner@example.com --name "Owner" --role admin --print-sql
```

This prints one SQL statement and, separately, a random password shown once.
Run the statement in the Cloudflare dashboard (D1 → the database → Console),
sign in at `/cms/login`, and change the password under Account. Without
`--print-sql` it writes to the database configured in `.env`. Run it again to
reset a forgotten password.

To disable an account:

```sql
UPDATE staff_users SET status = 'disabled' WHERE email = 'someone@example.com';
```

Schema: `backend/migrations/0002_staff_auth.sql`.

## Not included

Self-service password reset (needs an email provider) and two-factor sign-in.
