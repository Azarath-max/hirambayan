# Ops / Production Checklist

## Required env (API)
- `DATABASE_URL` (Neon/Postgres in production)
- `JWT_SECRET` (long random)
- `CORS_ORIGIN` (comma-separated exact origins)
- `NODE_ENV=production`
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `CLOUDINARY_FOLDER` (durable image uploads)

## Image storage
- Production uploads use Cloudinary when the `CLOUDINARY_*` env vars are set.
- Local dev falls back to `apps/api/uploads/` (ephemeral/not for production).
- Uploads validate decoded file magic bytes against the declared MIME type (JPEG/PNG/WebP/HEIC).
- Old local URLs (`/uploads/...` or `http://localhost...`) should be re-uploaded after migration.

## Database / migrations
- Migrations live in `apps/api/prisma/migrations/` and are applied with:
  `node scripts/deploy-migrations.mjs` (Render start command runs this before `npm run start`).
- Fresh database: runs the baseline migration then later migrations.
- Existing database previously created with `prisma db push` (no `_prisma_migrations` table): the script detects the existing schema, checks for aliases that differ only by letter case (aborts with a list if found so they can be renamed), marks `20261224000000_init` as applied once, then deploys later migrations.
- If the Render service was created manually instead of from `render.yaml`, update its build/start commands in the Render dashboard to match `render.yaml`.
- `User.nameLower` is nullable and not marked `@unique` in the Prisma schema on purpose so `prisma db push` can add it to populated tables without `--accept-data-loss`; the API backfills missing values on startup and the hardening migration adds the case-insensitive unique index and sets it `NOT NULL`.
- Do not use `prisma db push` against production anymore.
- Neon: keep automated backups / PITR enabled (plan-dependent). Before risky schema changes, create a restore point/branch.
- Restore drill: restore Neon branch/snapshot, point `DATABASE_URL` to it, run `node scripts/deploy-migrations.mjs` if needed, verify login/listings/bookings.
- Schema change workflow: edit `prisma/schema.prisma`, create a matching SQL migration folder, update `schema.postgres.prisma`, then run `npx prisma generate` and deploy.

## Monitoring / logs
- API emits JSON request logs with `x-request-id`; `helmet` security headers are enabled.
- `/health` checks the database (`SELECT 1`); returns `200` when healthy, `503` when the DB is unreachable. Render uses it as the health check path.
- Graceful shutdown handles `SIGTERM`/`SIGINT` and disconnects Prisma.
- Recommended: add Sentry DSN (API + Expo) and an uptime monitor against `/health`.

## Rate limiting / abuse
- Fixed-window limits are stored in the `RateLimit` table so they are shared across API instances; expired rows are purged on a schedule.
- If the DB is unavailable, the limiter falls back to per-instance in-memory buckets rather than failing open.
- `trust proxy` is set to `1` for Render so client IPs are correct.
- Add edge/WAF limits or CAPTCHA if abusive traffic appears.

## Trust / anti-alt-account rules
- New accounts start at trust score `60`; `LOW_TRUST_THRESHOLD = 70`.
- Low-trust borrowers (`trustScore < 70`) may have only one active booking (`PENDING`, `APPROVED`, `IN_TRANSIT`, `PICKED_UP`, `RETURNING`, `OVERDUE`).
- Trust scores are clamped to `0..100` on every change.
- On-time return bonus (`+10`) is capped: once per borrower/owner pair and at most once per 7 days. `Booking.trustDelta` stores the applied delta.
- Registration sends a random installation `deviceId` from the mobile app; the API stores only its SHA-256 hash in `User.deviceHash`.
- Accounts sharing the same `deviceHash` cannot borrow from or review each other (`SAME_DEVICE`).
- Admin user list shows linked-account counts (other active accounts on the same device) and deleted status.
- Privacy Policy discloses the hashed device/installation identifier.
- Password recovery codes are 16 uppercase hex chars; recovery rotates the code and bumps `tokenVersion`, revoking existing sessions.

## Push notifications
- `POST /auth/push-token` stores an Expo push token per user; API push helper sends on booking/report status changes.
- The mobile app registers tokens after login/registration (`expo-notifications` + `expo-device`): Android notification channel `default` (`#1E5B3F`), asks notification permission, then posts the Expo token to `/auth/push-token`. Web skips this.
- Push requires a development or release native build (not Expo Go on Android SDK 53+) and Expo/EAS credentials configured for project `bb0905ec-1c34-4304-a83d-d303ec5fe817`. After installing the new APK, grant notification permission and log in once.
- `EXPO_ACCESS_TOKEN` can be set on the API if Expo push security is enabled.

## Safety / account
- Registration requires Terms/Privacy acceptance and returns a one-time recovery code.
- `/auth/recover` resets password with alias + recovery code and rotates the recovery code.
- `DELETE /auth/me` (password confirmation required) hides active listings, clears profile/device/recovery/push data, tombstones the alias, and increments `tokenVersion` so all sessions are revoked.
- Deleted accounts are rejected by login and by auth middleware.

## Admin / reports audit
- Report status changes write a `ReportEvent` row (admin, from/to status, note, timestamp) for auditability.
- The admin Reports screen shows the latest audit events for each report.
- Report evidence URLs must be `http(s)` or `/uploads/...` paths.

## Tests / CI
- API: `npm run test` (in `apps/api`) runs unit tests plus `src/api.integration.test.ts`.
- The integration test creates a temporary SQLite DB in `apps/api/prisma/` with `prisma db push --skip-generate`, starts the app on an ephemeral port, and covers health, registration/trust, duplicate alias, low-trust active-booking limit, same-device block, approve/pickup/return trust bonus and 7-day cap, report resolve with audit + penalty, password recovery revocation, account deletion, and admin search. The temp DB is removed afterward.
- CI (`.github/workflows/ci.yml`) runs API typecheck + tests + build and mobile lint + typecheck + web build.
- `npm audit --omit=dev` in the mobile workspace reports 3 moderate advisories in Expo's build tooling (`@expo/fingerprint` → `minimatch`); `npm audit fix --force` would downgrade Expo to SDK 52, so it is intentionally not applied. Re-check after Expo SDK upgrades.
