# CMS administration frontend

The current views and actions use mock data. Target backend authorization,
validation, persistence, publishing, and audit contracts are in
[`../backend/README.md`](../backend/README.md).

The `/cms` route group provides an operations shell with navigation for
products, combinations, pricing, images, and promotions. Typed mock services
feed the read-only management tables.

The action buttons are presentation-only. Authentication, authorization,
validation, persistence, media storage, publishing, and audit history remain
backend responsibilities.

## Sign-in

With API data, every page in `app/cms/(console)` requires a staff session and
redirects to `/cms/login` without one. Pages must load data with `staffRequest`
(`services/staffSession.server.ts`), which forwards the session to the API.
Sections without a backend say they are not available instead of showing demo
content. With mock data there is no sign-in. See
[`../backend/authentication.md`](../backend/authentication.md).
