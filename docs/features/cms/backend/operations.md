# CMS Operations

Staff accounts, the activity log, and earlier menus. Admins only: signed out
returns `401`, `editor` returns `403`. Tests:
`backend/tests/test_cms_operations_api.py`. No schema change.

| Request | Result |
|---|---|
| `GET /api/v1/cms/staff` | Every account, with its last sign-in |
| `POST /api/v1/cms/staff` `{ email, displayName, role }` | `201` with the account and its first password; `409 staff_exists` |
| `PUT /api/v1/cms/staff/{id}` `{ displayName, role, status, updatedAt }` | The account; `409 edit_conflict`, `own_account` |
| `POST /api/v1/cms/staff/{id}/password-reset` | The account and a new password; `409 own_account` |
| `GET /api/v1/cms/activity?before=&signIns=` | 50 events, newest first, and `nextBefore` |
| `GET /api/v1/cms/menu-versions` | The 20 latest menus |
| `POST /api/v1/cms/menu-versions/{id}/restore` `{ currentReleaseId }` | The list; `404 menu_version_not_found`, `409 edit_conflict` |

## Staff accounts

- The server generates passwords, returns them once, and stores only the hash.
- A reset signs the account out everywhere and lifts its sign-in lock. Too many
  failures from one address still block that address for 15 minutes.
- Disabling an account ends its sessions at once. Accounts are not deleted, so
  the activity log keeps their names.
- Admins cannot change their own role or status, and the database refuses a
  change that would leave no active admin.

## Activity

Reads `audit_events`. Sign-ins are left out unless asked for. Events hold no
passwords, emails, or customer details.

## Earlier menus

Every import keeps the menu it replaced, including edits made to it and its
prices. Restoring makes it live in every restaurant in one step, and the
replaced menu can be restored in turn. A restaurant added later may have no
prices in an earlier menu; the CMS names those restaurants before confirming.
Restaurant details and ordering settings are not part of a menu.
