# Vehicle Hub PK admin

Separate administration Worker for Vehicle Hub PK. The public website stays on the existing static Worker and is not served from this project.

Proposed hostname: `admin.vehiclehubpk.com`

This Worker is not deployed by the public `wrangler.jsonc`. Do not point the public Worker at this directory.

## Local setup

```bash
cd admin
npm install
cp .dev.vars.example .dev.vars
# Replace the example values in .dev.vars with local-only secrets.
npx wrangler d1 migrations apply vehicle-hub-pk-admin --local
npx wrangler dev --local --port 8788
```

Sign-in is off for now. `LOGIN_REQUIRED` is `false` in `wrangler.jsonc`, so the dashboard opens without an account. Set `LOGIN_REQUIRED` to `true` to restore the login screen, Owner bootstrap, and authenticator check.

Create the first Owner with `POST /api/setup` and header `X-Bootstrap-Token` after login is turned back on. The Owner must enroll an authenticator before the dashboard opens.

## Bindings

- D1: `vehicle-hub-pk-admin`
- R2: `vehicle-hub-pk-admin-media` for uploaded images only

The `database_id` in `wrangler.jsonc` is a local placeholder. Create the real D1 database and R2 bucket only after an approved deploy.

## Publishing

`POST /api/publish` requires Owner or Publisher permission. It records a blocked job and does not change the public website.

## Backup and rollback

Owners can download a JSON backup. The download omits password hashes, TOTP secrets, sessions, and recovery codes. D1 Time Travel remains the database-level restore path after the database exists in Cloudflare.

Publishers and Owners can roll a content revision back inside the admin database. Rollback does not rewrite public HTML.
