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
- Old local URLs (`/uploads/...` or `http://localhost...`) should be re-uploaded after migration.

## Database / backups
- Neon: keep automated backups / PITR enabled (plan-dependent). Before risky schema changes, create a restore point/branch.
- Restore drill: restore Neon branch/snapshot, point `DATABASE_URL` to it, run `prisma db push --schema=prisma/schema.postgres.prisma` only if needed, verify login/listings/bookings.
- Schema deploy (prod): `npx prisma db push --schema=prisma/schema.postgres.prisma`

## Monitoring / logs
- API emits JSON request logs with `x-request-id`.
- `/health` returns service/env/time for uptime checks.
- Recommended: add Sentry DSN (API + Expo) and an uptime monitor against `/health`.

## Abuse/rate limiting
- Basic in-memory rate limits exist for auth/uploads/reports (per instance). For stronger protection use Upstash Redis or edge/WAF limits.
- Add CAPTCHA only if spam appears.

## Push notifications
- `POST /auth/push-token` stores an Expo push token per user.
- `apps/api/src/push.ts` contains Expo push send helper. Wire it to booking/report status transitions as needed.

## Safety / account
- Registration requires Terms/Privacy acceptance and returns a one-time recovery code.
- `/auth/recover` resets password with alias + recovery code and rotates the recovery code.
- `/auth/me` DELETE anonymizes the account (password confirmation required).
